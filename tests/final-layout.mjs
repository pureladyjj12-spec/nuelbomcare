import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
const { chromium } = await import(
  process.env.PLAYWRIGHT_CORE || "playwright-core"
);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
const base = process.env.TEST_URL || "http://localhost:5187/",
  out = process.env.QA_SCREENSHOTS;
try {
  const p = await b.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
  });
  const issues = new Set(),
    routes = new Set(["/"]),
    logs = new Set();
  p.on("pageerror", (e) => logs.add(e.message));
  p.on("console", (m) => {
    if (["warning", "error"].includes(m.type())) logs.add(m.text());
  });
  async function go(path) {
    await p.goto(base + "#" + path);
    await p.locator("main h1").first().waitFor();
    await p.evaluate(() => document.fonts.ready);
  }
  for (const path of routes) {
    await go(path);
    if (await p.getByText("페이지를 찾을 수 없습니다", { exact: true }).count())
      issues.add("Missing " + path);
    for (const href of await p
      .locator('a[href^="#/"]')
      .evaluateAll((as) => as.map((a) => a.hash.slice(1).split("?")[0])))
      routes.add(href);
  }
  const samples = [
    "/",
    "/activities",
    "/activity/brain",
    "/activity/brain/recall",
    "/activity/check",
    "/activity/mind",
    "/activity/mind/stream",
    "/activity/day",
    "/activity/memory",
    "/activity/records",
    "/account",
    "/activity/mood",
  ];
  let layouts = 0;
  for (const width of [360, 390, 768, 1024, 1440, 1920]) {
    await p.setViewportSize({ width, height: width < 500 ? 844 : 900 });
    for (const size of ["기본", "아주 크게", "200%"]) {
      await p.evaluate(
        () => (document.documentElement.style.fontSize = "125%"),
      );
      await p
        .getByRole("button", {
          name: "글자 크기 " + (size === "200%" ? "기본" : size),
          exact: true,
        })
        .click();
      for (const route of samples) {
        await go(route);
        if (size === "200%")
          await p.evaluate(
            () => (document.documentElement.style.fontSize = "250%"),
          );
        layouts++;
        const overflow = await p.evaluate(() =>
          Array.from(document.querySelectorAll("body *"))
            .filter(
              (el) =>
                el instanceof HTMLElement &&
                el.getBoundingClientRect().width &&
                (el.getBoundingClientRect().right > innerWidth + 1 ||
                  el.getBoundingClientRect().left < -1) &&
                getComputedStyle(el).position !== "fixed",
            )
            .map((el) => el.tagName + "." + el.className)
            .slice(0, 4),
        );
        if (overflow.length)
          issues.add([width, size, route, overflow].join(" "));
        if (
          out &&
          size === "기본" &&
          [390, 1440].includes(width) &&
          route === "/"
        ) {
          await mkdir(out, { recursive: true });
          await p.evaluate(() => window.scrollTo(0, 0));
          await p.screenshot({
            path: out + "/home-" + width + ".png",
            fullPage: true,
          });
        }
      }
    }
  }
  if (process.env.AXE_PATH)
    for (const route of samples) {
      await go(route);
      await p.addScriptTag({ path: process.env.AXE_PATH });
      const results = await p.evaluate(async () => {
        const r = await window.axe.run(document, {
          runOnly: {
            type: "tag",
            values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
          },
        });
        return r.violations.map((v) => [
          v.id,
          v.nodes.map((n) => n.target.join(" ")).slice(0, 6),
        ]);
      });
      for (const result of results)
        issues.add(route + " " + JSON.stringify(result));
    }
  console.log(
    JSON.stringify(
      { routes: routes.size, layouts, issues: [...issues], console: [...logs] },
      null,
      2,
    ),
  );
  assert.equal(issues.size + logs.size, 0);
} finally {
  await b.close();
}
