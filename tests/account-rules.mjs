// Uses only loopback emulator endpoints and synthetic accounts.
import assert from "node:assert/strict";
const ns = "demo-nuelbom-default-rtdb",
  project = "demo-nuelbom";
const auth = "http://127.0.0.1:9099",
  db = "http://127.0.0.1:9000";
const password = "Demo-account-123!";
async function identity(method, payload) {
  const r = await fetch(
    auth +
      "/identitytoolkit.googleapis.com/v1/accounts:" +
      method +
      "?key=demo-key",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
  );
  assert.equal(r.status, 200, method);
  return r.json();
}
async function database(path, method, token, value) {
  const url = new URL(db + "/" + path + ".json");
  url.searchParams.set("ns", ns);
  if (token) url.searchParams.set("auth", token);
  return fetch(url, {
    method,
    body: value === undefined ? undefined : JSON.stringify(value),
  });
}
async function make(label) {
  const email = label + "-" + crypto.randomUUID() + "@example.invalid";
  const u = await identity("signUp", {
    email,
    password,
    returnSecureToken: true,
  });
  await identity("sendOobCode", {
    requestType: "VERIFY_EMAIL",
    idToken: u.idToken,
  });
  const codes = await (
    await fetch(auth + "/emulator/v1/projects/" + project + "/oobCodes")
  ).json();
  await identity("update", {
    oobCode: codes.oobCodes.find((c) => c.email === email).oobCode,
  });
  const verified = await identity("signInWithPassword", {
    email,
    password,
    returnSecureToken: true,
  });
  return { ...verified, unverified: u.idToken };
}
const a = await make("test-a"),
  b = await make("test-b"),
  root = "accounts/" + a.localId;
for (let i = 0; i < 40; i++) {
  if ((await database(root, "GET", a.idToken)).ok) break;
  await new Promise((r) => setTimeout(r, 500));
}
const e = {
  id: "2026-12-03.mood",
  day: "2026-12-03",
  kind: "mood",
  at: 1,
  seconds: 1,
};
for (const [path, value] of Object.entries({
  profiles: { nickname: "가상별명" },
  "activity_logs/2026-12-03~mood": e,
  "favorites/hands": true,
  user_preferences: { fontSize: 2 },
})) {
  assert.equal(
    (await database(root + "/" + path, "PUT", a.idToken, value)).status,
    200,
    "own " + path,
  );
  assert.equal(
    (await database(root + "/" + path, "DELETE", a.idToken)).status,
    200,
  );
  assert.equal(
    (await database(root + "/" + path, "PUT", a.idToken, value)).status,
    200,
  );
  for (const token of [undefined, b.idToken, a.unverified]) {
    for (const [method, payload] of [["GET"], ["PUT", value], ["DELETE"]]) {
      assert.ok(
        [401, 403].includes(
          (await database(root + "/" + path, method, token, payload)).status,
        ),
        "deny " + path + " " + method,
      );
    }
  }
}
assert.ok(
  !(await database(root + "/profiles/medical", "PUT", a.idToken, "test")).ok,
);
assert.ok(
  !(
    await database(root + "/activity_logs/2026-12-03~mood", "PUT", a.idToken, {
      ...e,
      answer: "test",
    })
  ).ok,
);
assert.ok(!(await database("access/" + a.localId, "PUT", a.idToken, true)).ok);
assert.ok(!(await database(root, "DELETE", b.idToken)).ok);
await identity("delete", { idToken: a.idToken }); // external Auth deletion exercises the trusted cleanup trigger
async function adminRead(path) {
  return (
    await fetch(db + "/" + path + ".json?ns=" + ns, {
      headers: { Authorization: "Bearer owner" },
    })
  ).json();
}
for (let i = 0; i < 40; i++) {
  if (
    (await adminRead(root)) === null &&
    (await adminRead("access/" + a.localId)) === null
  )
    break;
  await new Promise((r) => setTimeout(r, 500));
}
assert.equal(await adminRead(root), null);
assert.equal(await adminRead("access/" + a.localId), null);
assert.ok(
  !(await database(root + "/favorites/hands", "PUT", a.idToken, true)).ok,
);
assert.equal(
  (
    await database(
      "accounts/" + b.localId + "/favorites/chair",
      "PUT",
      b.idToken,
      true,
    )
  ).status,
  200,
);
await identity("delete", { idToken: b.idToken });
console.log(
  "PASS verified owner CRUD isolation across all four groups, unverified/guest denial, shape constraints, Auth deletion cleanup and surviving second account",
);
