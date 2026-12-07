import {
  antiques,
  baskets,
  games,
  levels,
  oddities,
  pictures,
  type Game,
  type Level,
} from "./questions.ts";
export function shuffle<T>(values: readonly T[], random = Math.random): T[] {
  const copy = [...values];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
export type Tile = { label: string; symbol?: string; ink?: string };
export type Round = {
  prompt: string;
  tiles: Tile[];
  answer: number[];
  hint: string;
  note?: string;
  photo?: number;
  study?: Tile[];
};
const money = (n: number) => n.toLocaleString("ko-KR") + "원";
function question(
  game: Game,
  d: number,
  index: number,
  variant: number,
  practice: boolean,
): Round {
  const count = practice ? 2 : 2 + d;
  if (game === "pairs") {
    const pool = shuffle(pictures).slice(0, count);
    return {
      prompt: "카드를 두 장씩 열어 같은 그림을 찾으세요.",
      tiles: shuffle([...pool, ...pool]).map(([symbol, label]) => ({
        symbol,
        label,
      })),
      answer: [],
      hint: "첫 카드의 이름과 위치를 기억하고 같은 그림을 찾아보세요.",
    };
  }
  if (game === "order") {
    const tiles = shuffle(
      Array.from({ length: practice ? 3 : 4 + d * 2 }, (_, i) => ({
        label: String(i + 1),
      })),
    );
    return {
      prompt: "1부터 작은 순서대로 숫자를 누르세요.",
      tiles,
      answer: tiles.map((_, i) =>
        tiles.findIndex((t) => t.label === String(i + 1)),
      ),
      hint: "다음 숫자를 천천히 찾아보세요.",
    };
  }
  if (game === "recall") {
    const pool = shuffle(pictures)
      .slice(0, count + 1 + d)
      .map(([symbol, label]) => ({ symbol, label }));
    const study = pool.slice(0, count),
      tiles = shuffle(pool);
    return {
      prompt: "조금 전 보았던 그림을 모두 고르세요.",
      tiles,
      study,
      answer: study.map((t) => tiles.indexOf(t)),
      hint: "그림을 다시 보고 이름을 소리 내어 말해 보세요.",
    };
  }
  if (game === "odd") {
    const [common, other, hint] = oddities[variant % oddities.length];
    const tiles = shuffle(
      Array.from({ length: 3 + d * 2 }, (_, i) => {
        const [symbol, label] = i ? common : other;
        return {
          symbol,
          label,
          ink: label.startsWith("주황") ? "#bd510a" : "#215785",
        };
      }),
    );
    return {
      prompt: "다른 그림 하나를 골라 주세요.",
      tiles,
      answer: [tiles.findIndex((t) => t.label === other[1])],
      hint,
    };
  }
  if (game === "vintage") {
    const [label, note, hint] = antiques[variant],
      options = shuffle(antiques.filter((a) => a[0] !== label)).slice(
        0,
        count - 1,
      );
    const tiles = shuffle([
      { label },
      ...options.map(([name]) => ({ label: name })),
    ]);
    return {
      prompt: "이 물건의 이름은 무엇일까요?",
      tiles,
      answer: [tiles.findIndex((t) => t.label === label)],
      hint,
      note,
      photo: variant,
    };
  }
  const items = baskets[variant].slice(0, d === 2 ? 3 : 2),
    total = items.reduce((s, item) => s + item[1], 0),
    change = index % 2 === 1;
  const price = change ? 10000 - total : total;
  const tiles = shuffle(
    Array.from({ length: count }, (_, i) => ({
      label: money(price + [0, 500, -500, 1000][i]),
    })),
  );
  const list = items.map(([name, n]) => name + " " + money(n)).join(", ");
  return {
    prompt:
      list +
      ". " +
      (change ? "만 원을 내면 거스름돈은 얼마일까요?" : "모두 얼마일까요?"),
    tiles,
    answer: [tiles.findIndex((t) => t.label === money(price))],
    hint: change
      ? "물건값을 모두 더한 뒤 만 원에서 빼 보세요."
      : "가격표의 금액을 하나씩 더해 보세요.",
    note:
      "물건값은 " +
      money(total) +
      "입니다." +
      (change ? " 거스름돈은 " + money(price) + "이에요." : ""),
  };
}
export function makeRounds(game: Game, level: Level, practice = false) {
  const d = practice ? 0 : levels.indexOf(level),
    length = practice || game === "pairs" || game === "order" ? 1 : 2 + d;
  const variants = shuffle(
    Array.from(
      { length: game === "vintage" ? antiques.length : 5 },
      (_, i) => i,
    ),
  );
  return Array.from({ length }, (_, i) =>
    question(game, d, i, variants[i], practice),
  );
}
export type GameResult = {
  id: string;
  game: Game;
  activity: string;
  difficulty: Level;
  correct: number;
  total: number;
  elapsedSeconds: number;
  completed: boolean;
  attempts: number;
  finishedAt: string;
};
export function totalFor(game: Game, rounds: Round[]) {
  if (game === "pairs") return rounds[0].tiles.length / 2;
  if (game === "order") return rounds[0].tiles.length;
  return rounds.length;
}
export type Play = {
  index: number;
  correct: number;
  attempts: number;
  picked: number[];
  found: number[];
  feedback: string;
  passed: boolean;
  locked: boolean;
  studying: boolean;
  done: boolean;
  missed: boolean;
};
export function initial(round: Round): Play {
  return {
    index: 0,
    correct: 0,
    attempts: 0,
    picked: [],
    found: [],
    feedback: "",
    passed: false,
    locked: false,
    studying: !!round.study,
    done: false,
    missed: false,
  };
}
type Action =
  | { type: "pick"; at: number }
  | { type: "submit" | "next" | "hide" | "review" };
export function move(game: Game, rounds: Round[], s: Play, a: Action): Play {
  if (s.done) return s;
  const r = rounds[s.index];
  if (a.type === "hide") return s.studying ? { ...s, studying: false } : s;
  if (a.type === "review")
    return r.study && !s.locked
      ? { ...s, studying: true, picked: [], feedback: "" }
      : s;
  if (a.type === "next") {
    if (!s.locked) return s;
    if (game === "pairs" && s.found.length < r.tiles.length)
      return { ...s, picked: [], locked: false, feedback: "" };
    if (s.index + 1 === rounds.length) return { ...s, done: true };
    return {
      ...initial(rounds[s.index + 1]),
      index: s.index + 1,
      correct: s.correct,
      attempts: s.attempts,
    };
  }
  if (s.locked || s.studying) return s;
  if (a.type === "submit") {
    if (game !== "recall" || s.picked.length !== r.answer.length) return s;
    return verdict(
      s,
      r.answer.every((i) => s.picked.includes(i)),
      r,
    );
  }
  if (a.type !== "pick") return s;
  const i = a.at;
  if (!Number.isInteger(i) || !r.tiles[i] || s.found.includes(i)) return s;
  if (game === "recall") {
    const picked = s.picked.includes(i)
      ? s.picked.filter((x) => x !== i)
      : s.picked.length < r.answer.length
        ? [...s.picked, i]
        : s.picked;
    return { ...s, picked };
  }
  if (s.picked.includes(i)) return s;
  if (game === "pairs") {
    if (!s.picked.length) return { ...s, picked: [i], feedback: "" };
    const picked = [s.picked[0], i],
      match = r.tiles[picked[0]].label === r.tiles[i].label;
    return {
      ...s,
      picked,
      found: match ? [...s.found, ...picked] : s.found,
      correct: s.correct + Number(match),
      attempts: s.attempts + 1,
      locked: true,
      passed: match,
      feedback: match
        ? "같은 그림을 찾으셨어요!"
        : "두 그림의 위치를 기억해 두세요.",
    };
  }
  if (game === "order") {
    if (i !== r.answer[s.found.length])
      return {
        ...s,
        missed: true,
        passed: false,
        feedback: "다음은 " + (s.found.length + 1) + "입니다. 다시 찾아보세요.",
      };
    const found = [...s.found, i];
    return {
      ...s,
      found,
      correct: s.correct + Number(!s.missed),
      attempts: s.attempts + 1,
      missed: false,
      passed: true,
      locked: found.length === r.tiles.length,
      feedback: "순서에 맞게 찾으셨어요!",
    };
  }
  return verdict({ ...s, picked: [i] }, r.answer.includes(i), r);
}
function verdict(s: Play, pass: boolean, r: Round): Play {
  return {
    ...s,
    locked: true,
    passed: pass,
    attempts: s.attempts + 1,
    correct: s.correct + Number(pass),
    feedback:
      (pass ? "맞았어요! " : "함께 답을 살펴볼까요? ") +
      r.answer.map((i) => r.tiles[i].label).join(", ") +
      (r.note ? " · " + r.note : ""),
  };
}
export function resultFor(
  game: Game,
  difficulty: Level,
  rounds: Round[],
  s: Play,
  started: number,
): GameResult {
  return {
    id: crypto.randomUUID(),
    game,
    activity: games[game][0],
    difficulty,
    correct: s.correct,
    total: totalFor(game, rounds),
    elapsedSeconds: Math.max(0, Math.round((Date.now() - started) / 1000)),
    completed: s.done,
    attempts: s.attempts,
    finishedAt: new Date().toISOString(),
  };
}
