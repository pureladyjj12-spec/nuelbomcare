// Run against a local Vite server with Playwright Core and Chromium installed.
import assert from "node:assert/strict";
const { chromium } = await import(
  process.env.PLAYWRIGHT_CORE || "playwright-core"
);
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
});
try {
  const page = await browser.newPage({
    timezoneId: "Asia/Seoul",
    viewport: { width: 390, height: 840 },
  });
  page.setDefaultTimeout(4500);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const base = process.env.TEST_URL || "http://127.0.0.1:5185/";
  const goto = async (path) => {
    await page.goto(base + "#" + path);
  };
  const button = (name) => page.getByRole("button", { name, exact: true });
  const click = async (name) => {
    await button(name).click();
  };
  const saved = () =>
    page.evaluate(() =>
      Object.keys(localStorage)
        .filter((k) => k.startsWith("nb.entry."))
        .map((k) => JSON.parse(localStorage[k])),
    );
  await goto("/activity/records");
  await page
    .getByText("아직 활동 기록이 없습니다.", { exact: false })
    .waitFor();
  await goto("/activity/mood");
  await click("좋아요");
  assert.deepEqual(await saved(), []);
  await page.reload();
  await goto("/activity/records");
  await click("활동 기록 저장 꺼짐");
  await page.clock.install({ time: new Date("2026-12-03T14:58:00Z") });
  await goto("/activity/brain/order");
  await click("놀이 시작");
  for (const n of ["1", "2", "3", "4"]) await click(n);
  await click("결과 보기");
  await page.locator(".score").waitFor();
  assert.equal((await saved()).length, 1);
  await goto("/activity/mood");
  await click("매우 좋아요");
  await click("보통이에요");
  for (const path of ["day/hands", "mind/breath"]) {
    await goto("/activity/" + path);
    await click("활동을 마쳤어요");
    assert.ok(await button("오늘 완료했어요 ✓").isDisabled());
  }
  await page.getByText(/오늘의 네 가지 미션을 모두/).waitFor();
  const entries = await saved();
  assert.equal(entries.length, 4);
  assert.ok(!JSON.stringify(entries).includes("좋아요"));
  await page.reload();
  await goto("/");
  await page.getByText("4 / 4", { exact: true }).waitFor();
  await page.clock.fastForward(121000);
  await page.getByText("0 / 4", { exact: true }).waitFor();
  await goto("/activity/records");
  await page.getByRole("button",{name:/2026-12-03 참여/}).click();
  await page.getByText(/게임 1회 · 활동 시간/).waitFor();
  await page.getByText("2026-12-03 · 숫자 순서 맞추기").waitFor();
  await page.evaluate(() => {
    localStorage.setItem("nb.entry.damaged", "{");
    localStorage.setItem("nb.library.favorites", '["hands"]');
    localStorage.setItem("other", "keep");
  });
  await page.reload();
  await page.locator('.history a[href$="/hands"]').waitFor();
  page.once("dialog", (d) => d.dismiss());
  await click("전체 기록 삭제");
  assert.equal(
    await page.evaluate(
      () =>
        Object.keys(localStorage).filter((k) => k.startsWith("nb.entry."))
          .length,
    ),
    5,
  );
  assert.ok(
    await page.evaluate(() => localStorage.getItem("nb.entry.damaged")),
  );
  page.once("dialog", (d) => d.accept());
  await click("활동 기록 저장 켜짐");
  await goto("/activity/day/chair");
  await click("활동을 마쳤어요");
  assert.equal((await saved()).length, 0);
  await goto("/activity/records");
  page.once("dialog", (d) => d.accept());
  await click("전체 기록 삭제");
  assert.deepEqual(await page.evaluate(() => Object.keys(localStorage)), [
    "other",
  ]);
  await page.reload();
  await page.getByText(/아직 활동 기록이 없습니다/).waitFor();
  await page.evaluate(() =>
    localStorage.setItem(
      "nb.records",
      JSON.stringify([
        { day: "2026-12-02", text: "오늘의 마음 · 비공개 내용" },
        { day: "2026-12-02", text: "꽃 카드 기억하기 완료" },
      ]),
    ),
  );
  await page.reload();
  page.once("dialog", (d) => d.accept());
  await click("참여 정보만 옮기고 저장 켜기");
  assert.equal((await saved()).length, 2);
  assert.equal(
    await page.evaluate(() => localStorage.getItem("nb.records")),
    null,
  );
  assert.ok(!JSON.stringify(await saved()).includes("비공개"));
  assert.deepEqual(errors, []);
  console.log(
    "PASS: empty state, opt out/in, real game, mood privacy, four missions, duplicate protection, reload, midnight, calendar, damaged record, favorites, cancel, revoke and erase",
  );
} finally {
  await browser.close();
}
