import assert from "node:assert/strict";
const { chromium } = await import(
  process.env.PLAYWRIGHT_CORE || "playwright-core"
);
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
});
try {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const base = process.env.TEST_URL || "http://localhost:5187/";
  await p.goto(base);
  await p.locator(".hero").waitFor();
  const key = (k) => p.keyboard.press(k);
  async function tabTo(locator) {
    for (let i = 0; i < 100; i++) {
      if (await locator.evaluate((e) => e === document.activeElement)) return;
      await key("Tab");
    }
    assert.fail("키보드 포커스가 대상에 도달하지 않았습니다.");
  }
  await key("Tab");
  assert.equal(
    await p.locator(".skip").evaluate((e) => e === document.activeElement),
    true,
  );
  await key("Enter");
  assert.equal(await p.evaluate(() => document.activeElement.id), "main");
  await p.reload();
  await p.locator(".hero").waitFor();
  const menu = p.getByRole("button", { name: "메뉴", exact: true });
  await tabTo(menu);
  await key("Enter");
  await p.locator(".mobileNav").waitFor();
  await key("Tab");
  await key("Escape");
  assert.equal(await menu.getAttribute("aria-expanded"), "false");
  assert.ok(
    await menu.evaluate(
      (e) =>
        e === document.activeElement &&
        getComputedStyle(e).outlineStyle !== "none",
    ),
  );
  await key("Enter");
  await tabTo(p.locator(".mobileNav a[href='#/activities']"));
  await key("Enter");
  await p.getByRole("heading", { name: "활동마당", exact: true }).waitFor();
  await tabTo(p.locator('main a[href="#/activity/brain"]'));
  await key("Enter");
  await p.locator(".libraryCard").first().waitFor();
  await tabTo(p.locator('.libraryCard[href$="/order"]'));
  await key("Enter");
  await tabTo(p.getByRole("button", { name: "어려움", exact: true }));
  await key("Space");
  assert.equal(
    await p
      .getByRole("button", { name: "어려움", exact: true })
      .getAttribute("aria-pressed"),
    "true",
  );
  await tabTo(p.getByRole("button", { name: "놀이 시작", exact: true }));
  await key("Enter");
  for (let n = 1; n <= 8; n++) {
    await tabTo(p.getByRole("button", { name: String(n), exact: true }));
    await key("Enter");
  }
  await tabTo(p.getByRole("button", { name: "결과 보기", exact: true }));
  await key("Enter");
  await p.locator(".score").waitFor();
  assert.match(await p.locator(".score").innerText(), /8개/);
  await p.goto(base + "activity/mind/stream");
  await p.locator("video").waitFor();
  await p.reload();
  await p.locator("video").waitFor();
  assert.ok(await p.locator("video").evaluate((v) => v.paused));
  await p.getByRole("link", { name: "홈으로", exact: true }).click();
  await p.locator(".hero").waitFor();
  console.log(
    "PASS keyboard skip, disclosure, Escape focus, menu, hard-level game, score, clean deep-link refresh and home",
  );
} finally {
  await browser.close();
}
