import assert from "node:assert/strict";
const { chromium } = await import(
  process.env.PLAYWRIGHT_CORE || "playwright-core"
);
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
});
const url = "http://127.0.0.1:5186/",
  mock = "http://127.0.0.1:9099";
const cred = {
  email: "browser-" + crypto.randomUUID() + "@example.invalid",
  pw: "Browser-demo-987!",
};
try {
  const guest = await browser.newPage();
  const remote = [];
  guest.on("request", (r) => {
    if (!r.url().startsWith("http://localhost:5187/"))
      remote.push(new URL(r.url()).hostname);
  });
  await guest.goto("http://localhost:5187/#/account");
  await guest.getByText("Firebase 연결 준비 중").waitFor();
  for (const [mode, submit] of [
    ["로그인", "로그인 진행"],
    ["회원가입", "회원가입 진행"],
    ["비밀번호 재설정", "재설정 메일 요청"],
  ]) {
    await guest.getByRole("button", { name: mode, exact: true }).click();
    assert.ok(
      await guest
        .getByRole("button", { name: submit, exact: true })
        .isDisabled(),
    );
  }
  await guest.getByRole("link", { name: "회원가입 없이 활동하기" }).click();
  assert.equal(guest.url().split("#")[1], "/activities");
  assert.deepEqual(remote, []);
  await guest.close();
  const page = await browser.newPage(),
    errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(15000);
  const goto = (p, path) => p.goto(url + "#" + path),
    btn = (p, s) => p.getByRole("button", { name: s, exact: true }),
    click = (p, s) => btn(p, s).click();
  const signIn = async (p, pw) => {
    await goto(p, "/account");
    await p.getByLabel("이메일", { exact: true }).fill(cred.email);
    await p.getByLabel("비밀번호", { exact: true }).fill(pw);
    await click(p, "로그인 진행");
  };
  const codes = async () =>
    (
      await (
        await fetch(mock + "/emulator/v1/projects/demo-nuelbom/oobCodes")
      ).json()
    ).oobCodes.filter((c) => c.email === cred.email);
  const apply = async (method, body) => {
    const resp = await fetch(
      mock +
        "/identitytoolkit.googleapis.com/v1/accounts:" +
        method +
        "?key=demo-key",
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      },
    );
    assert.ok(resp.ok, method);
  };
  await goto(page, "/activity/records");
  await click(page, "활동 기록 저장 꺼짐");
  await goto(page, "/activity/mood");
  await click(page, "좋아요");
  await goto(page, "/account");
  await click(page, "회원가입");
  await page.getByLabel("이메일", { exact: true }).fill(cred.email);
  await page.getByLabel("비밀번호", { exact: true }).fill(cred.pw);
  await click(page, "회원가입 진행");
  await click(page, "인증 메일 보내기");
  await page.getByText("인증 메일을 보냈습니다.").waitFor();
  await apply("update", {
    oobCode: (await codes()).find((c) => c.requestType === "VERIFY_EMAIL")
      .oobCode,
  });
  await click(page, "인증 상태 확인");
  await page.getByText("참여 기록 0건").waitFor();
  if (await btn(page, "다시 연결").isVisible()) await click(page, "다시 연결");
  await page.getByLabel("닉네임 (선택)").fill("가상별명");
  await click(page, "닉네임 저장");
  await page.getByText("닉네임을 반영했습니다.").waitFor();
  assert.ok(await btn(page, "동의한 기록 가져오기").isDisabled());
  await page.getByRole("checkbox").check();
  await click(page, "동의한 기록 가져오기");
  await page.getByText("참여 기록 1건").waitFor();
  await goto(page, "/activity/brain/flowers");
  await click(page, "기억했어요");
  await click(page, "장미");
  await goto(page, "/activity/day");
  await page.locator(".libGrid article button").first().click();
  await goto(page, "/account");
  await page.getByLabel("글자 크기", { exact: true }).selectOption("2");
  await page.getByText("참여 기록 2건").waitFor();
  const other = await browser.newPage();
  await signIn(other, "Wrong-demo-pass");
  await other.getByText("이메일과 비밀번호를 다시 확인해 주세요.").waitFor();
  await signIn(other, cred.pw);
  await other.getByText("참여 기록 2건").waitFor();
  assert.equal(
    await other.getByLabel("닉네임 (선택)").inputValue(),
    "가상별명",
  );
  assert.equal(
    await other.getByLabel("글자 크기", { exact: true }).inputValue(),
    "2",
  );
  await other.locator(".account li a").first().waitFor();
  await click(other, "로그아웃");
  await btn(other, "로그인 진행").waitFor();
  assert.ok(
    !(await other.evaluate(() =>
      Object.keys(sessionStorage).some((k) =>
        k.startsWith("firebase:authUser:"),
      ),
    )),
  );
  assert.ok(
    !(await other.evaluate(() =>
      JSON.stringify({ ...localStorage, ...sessionStorage }).includes(
        "가상별명",
      ),
    )),
  );
  await click(other, "비밀번호 재설정");
  await other.getByLabel("이메일", { exact: true }).fill(cred.email);
  await click(other, "재설정 메일 요청");
  await other.getByText(/안내 메일이 도착합니다/).waitFor();
  const newPassword = "Changed-demo-987!";
  await apply("resetPassword", {
    oobCode: (await codes()).find((c) => c.requestType === "PASSWORD_RESET")
      .oobCode,
    newPassword,
  });
  await click(other, "로그인");
  await signIn(other, newPassword);
  await other.getByText("참여 기록 2건").waitFor();
  await click(other, "회원 탈퇴 및 데이터 삭제");
  await other.getByLabel("탈퇴 확인용 현재 비밀번호").fill(newPassword);
  other.once("dialog", (d) => d.dismiss());
  await click(other, "계정 영구 삭제");
  await other.getByText("참여 기록 2건").waitFor();
  other.once("dialog", (d) => d.accept());
  await click(other, "계정 영구 삭제");
  await btn(other, "로그인 진행").waitFor();
  await signIn(other, newPassword);
  await other.getByText("이메일과 비밀번호를 다시 확인해 주세요.").waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "PASS real emulator browser signup, verification, consent, two browsers, nickname, games, favorites, size, errors, reset, logout, withdrawal",
  );
} finally {
  await browser.close();
}
