import test from "node:test";
import assert from "node:assert/strict";
import {
  makeRounds,
  initial,
  move,
  totalFor,
  shuffle,
  resultFor,
} from "../src/games/engine.ts";
import { games, levels, antiques } from "../src/games/questions.ts";
test("Fisher–Yates swaps without changing the input", () => {
  const original = [1, 2, 3, 4];
  assert.deepEqual(
    shuffle(original, () => 0),
    [2, 3, 4, 1],
  );
  assert.deepEqual(original, [1, 2, 3, 4]);
});
for (const game of Object.keys(games)) {
  for (const level of levels)
    test(games[game][0] + " · " + level, () => {
      const rounds = makeRounds(game, level);
      let s = initial(rounds[0]);
      const act = (type, at) => (s = move(game, rounds, s, { type, at }));
      for (const r of rounds) {
        if (game === "pairs") {
          const wrong = r.tiles.findIndex((t) => t.label !== r.tiles[0].label);
          act("pick", 0);
          assert.equal(act("pick", 0).picked.length, 1);
          act("pick", wrong);
          assert.equal(s.correct, 0);
          act("next");
          for (const label of new Set(r.tiles.map((t) => t.label))) {
            const positions = r.tiles.flatMap((t, i) =>
              t.label === label ? [i] : [],
            );
            assert.equal(positions.length, 2);
            positions.forEach((i) => act("pick", i));
            const score = s.correct;
            act("pick", positions[1]);
            assert.equal(s.correct, score);
            act("next");
          }
          assert.equal(s.attempts, totalFor(game, rounds) + 1);
        } else if (game === "order") {
          assert.deepEqual(
            r.answer.map((i) => +r.tiles[i].label),
            Array.from({ length: r.tiles.length }, (_, i) => i + 1),
          );
          for (const i of r.answer) {
            act("pick", i);
            const score = s.correct;
            act("pick", i);
            assert.equal(s.correct, score);
          }
          act("next");
        } else {
          if (game === "recall") {
            act("pick", 0);
            assert.deepEqual(s.picked, []);
            act("hide");
            act("pick", 0);
            act("review");
            assert.deepEqual(s.picked, []);
            act("hide");
            act("submit");
            assert.ok(!s.locked);
            r.answer.forEach((i) => act("pick", i));
            act("submit");
            assert.deepEqual(
              r.answer.map((i) => r.tiles[i].label),
              r.study.map((t) => t.label),
            );
          } else {
            if (game === "vintage") {
              assert.equal(r.tiles[r.answer[0]].label, antiques[r.photo][0]);
              assert.ok(r.note);
            }
            if (game === "odd") {
              assert.equal(
                r.tiles.filter((t) => t.label === r.tiles[r.answer[0]].label)
                  .length,
                1,
              );
            }
            if (game === "market") {
              const prices = [...r.prompt.matchAll(/([\d,]+)원/g)].map((m) =>
                Number(m[1].replaceAll(",", "")),
              );
              const sum = prices.reduce((a, b) => a + b);
              assert.equal(
                r.tiles[r.answer[0]].label,
                (r.prompt.includes("거스름돈")
                  ? 10000 - sum
                  : sum
                ).toLocaleString("ko-KR") + "원",
              );
            }
            act("pick", r.answer[0]);
          }
          assert.ok(s.locked);
          const before = s;
          act("pick", 0);
          act("submit");
          assert.equal(s, before);
          act("next");
        }
      }
      assert.ok(s.done);
      const value = resultFor(game, level, rounds, s, Date.now() - 3000);
      assert.equal(value.total, value.correct);
      assert.equal(value.elapsedSeconds, 3);
      assert.ok(value.completed);
      assert.equal(value.activity, games[game][0]);
      assert.equal(value.difficulty, level);
      assert.equal(move(game, rounds, s, { type: "next" }), s);
      assert.equal(initial(rounds[0]).correct, 0);
    });
  test(games[game][0] + " · 연습과 난이도", () => {
    assert.equal(makeRounds(game, "어려움", true).length, 1);
    const sizes = levels.map(
      (level) => makeRounds(game, level)[0].tiles.length,
    );
    assert.ok(sizes[0] < sizes[1] && sizes[1] < sizes[2]);
  });
}
test("순서 오답 후 재선택은 한 번만 진행하고 첫 시도 점수를 올리지 않는다", () => {
  const rounds = makeRounds("order", "쉬움"),
    answer = rounds[0].answer;
  let s = move("order", rounds, initial(rounds[0]), {
    type: "pick",
    at: answer[1],
  });
  s = move("order", rounds, s, { type: "pick", at: answer[0] });
  assert.equal(s.correct, 0);
  assert.equal(s.found.length, 1);
});
