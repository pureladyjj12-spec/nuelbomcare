import test from "node:test";
import assert from "node:assert/strict";
import {
  setAllowed,
  readEvents,
  writeEvent,
  clearLegacy,
  clearAll,
  streak,
  shift,
} from "../src/activity.ts";
function storage() {
  const s = {};
  for (const [k, v] of Object.entries({
    getItem: (key) => s[key] ?? null,
    setItem: (key, v) => {
      s[key] = v;
    },
    removeItem: (key) => {
      delete s[key];
    },
  }))
    Object.defineProperty(s, k, { value: v });
  return s;
}
const game = {
  id: "abcdef01-2345-6789-abcd-ef0123456789",
  at: 1,
  day: "2026-12-03",
  kind: "game",
  game: "order",
  seconds: 9,
};
test("동의 전 저장 거부, 동의 후 동일 게임 중복 방지, 철회", () => {
  const s = storage();
  writeEvent(s, game);
  assert.deepEqual(readEvents(s), []);
  setAllowed(s, true);
  writeEvent(s, game);
  writeEvent(s, game);
  assert.deepEqual(readEvents(s), [game]);
  setAllowed(s, false);
  assert.deepEqual(readEvents(s), []);
  assert.deepEqual(Object.keys(s), []);
});
test("손상된 항목 격리와 날짜·게임 검증", () => {
  const s = storage();
  setAllowed(s, true);
  writeEvent(s, game);
  s.setItem("nb.entry.broken", "{");
  s.setItem("nb.entry.null", "null");
  writeEvent(s, { ...game, day: "2026-02-30" });
  writeEvent(s, { ...game, game: "unknown" });
  assert.deepEqual(readEvents(s), [game]);
});
test("연속 참여와 월·연도 경계", () => {
  const end = "2027-01-02",
    events = Array.from({ length: 7 }, (_, i) => ({
      ...game,
      day: shift(end, -i),
    }));
  assert.equal(streak(events, end), 7);
  assert.equal(streak(events.slice(0, 3), end), 3);
  assert.equal(streak(events, shift(end, 1)), 7);
  assert.equal(streak(events, shift(end, 2)), 0);
});
test("이전 자유문 삭제와 전체 삭제 범위", () => {
  const s = storage();
  for (const key of [
    "other",
    "nb.records",
    "nb.library.recent",
    "nb.missions.2025",
    "nb.size",
    "nb.library.favorites",
  ])
    s.setItem(key, "[]");
  clearLegacy(s);
  assert.deepEqual(Object.keys(s), [
    "other",
    "nb.size",
    "nb.library.favorites",
  ]);
  clearAll(s);
  assert.deepEqual(Object.keys(s), ["other"]);
});
