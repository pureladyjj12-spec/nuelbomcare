import { games, type Game } from "./games/questions.ts";

export const missions = [
  {
    kind: "mood",
    title: "오늘의 기분 선택하기",
    minutes: 1,
    url: "/activity/mood",
  },
  {
    kind: "game",
    title: "인지자극 게임 참여하기",
    minutes: 3,
    url: "/activity/brain/order",
  },
  {
    kind: "exercise",
    title: "손가락 또는 의자 체조",
    minutes: 3,
    url: "/activity/day/hands",
  },
  {
    kind: "calm",
    title: "마음 안정 활동",
    minutes: 3,
    url: "/activity/mind/breath",
  },
] as const;
export type Kind = (typeof missions)[number]["kind"] | "memory";
export type GameId = Game | "flowers";
export type Event = {
  id: string;
  day: string;
  kind: Kind;
  seconds: number;
  at: number;
  game?: GameId;
};
export function dayKey(d = new Date()) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
export function shift(day: string, amount: number) {
  const d = new Date(day + "T12:00:00");
  d.setDate(d.getDate() + amount);
  return dayKey(d);
}
export function gameName(id?: GameId) {
  return id === "flowers" ? "꽃 카드 기억하기" : id ? games[id][0] : "";
}
export function streak(events: Event[], day: string) {
  const days = new Set(events.map((e) => e.day));
  let cursor = days.has(day) ? day : shift(day, -1),
    count = 0;
  while (days.has(cursor)) {
    count++;
    cursor = shift(cursor, -1);
  }
  return count;
}
export function unique(events: Event[]) {
  return [...new Map(events.map((e) => [e.id, e])).values()];
}
const prefix = "nb.entry.";
const consentKey = "nb.activityAllowed";
export function valid(e: Event) {
  return (
    e &&
    /^\d{4}-\d{2}-\d{2}$/.test(e.day) &&
    shift(e.day, 0) === e.day &&
    (e.kind === "memory" || missions.some((m) => m.kind === e.kind)) &&
    Number.isSafeInteger(e.at) &&
    e.at >= 0 &&
    Number.isSafeInteger(e.seconds) &&
    e.seconds >= 0 &&
    (e.kind === "game"
      ? (e.game === "flowers" || Object.hasOwn(games, e.game ?? "")) &&
        /^(?:[a-f0-9-]{36}|legacy-\d+)$/.test(e.id)
      : e.id === e.day + "." + e.kind)
  );
}
export function allowed(storage: Storage) {
  return storage.getItem(consentKey) === "1";
}
export function readEvents(storage: Storage) {
  const events: Event[] = [];
  for (const key of Object.keys(storage).filter((k) => k.startsWith(prefix))) {
    try {
      const e = JSON.parse(storage.getItem(key)!);
      if (valid(e) && key === prefix + e.id) {
        const { id, day, kind, seconds, at, game } = e;
        events.push({
          id,
          day,
          kind,
          seconds,
          at,
          ...(kind === "game" ? { game } : {}),
        });
      }
    } catch {
      /* Ignore one damaged entry without losing other dates. */
    }
  }
  return events.sort((a, b) => b.at - a.at);
}
export function writeEvent(storage: Storage, e: Event) {
  if (allowed(storage) && valid(e))
    storage.setItem(prefix + e.id, JSON.stringify(e));
}
export function setAllowed(storage: Storage, on: boolean) {
  if (on) storage.setItem(consentKey, "1");
  else {
    storage.removeItem(consentKey);
    for (const k of Object.keys(storage))
      if (k.startsWith(prefix)) storage.removeItem(k);
  }
}
export function clearLegacy(storage: Storage) {
  for (const k of Object.keys(storage)) {
    if (
      k === "nb.records" ||
      k.startsWith("nb.missions.") ||
      k === "nb.library.recent"
    )
      storage.removeItem(k);
  }
}
export function clearAll(storage: Storage) {
  for (const k of Object.keys(storage))
    if (k.startsWith("nb.")) storage.removeItem(k);
}

export function hasLegacy(storage: Storage) {
  return Object.keys(storage).some(
    (k) =>
      k === "nb.records" ||
      k === "nb.library.recent" ||
      k.startsWith("nb.missions."),
  );
}
// The prior format mixed free text and game results. Only recognized activity types cross the boundary.
export function legacyEvents(storage: Storage): Event[] {
  const rows = [];
  try {
    const source = JSON.parse(storage.getItem("nb.records") || "[]");
    if (Array.isArray(source))
      for (const [index, r] of source.entries()) {
        if (!r || typeof r.day !== "string") continue;
        const game =
          r.gameResult?.completed && Object.hasOwn(games, r.gameResult.game)
            ? r.gameResult.game
            : r.text === "꽃 카드 기억하기 완료"
              ? "flowers"
              : undefined;
        const kind = game
          ? "game"
          : typeof r.text === "string" && r.text.startsWith("오늘의 마음 · ")
            ? "mood"
            : typeof r.text === "string" && r.text.startsWith("추억 여행 · ")
              ? "memory"
              : undefined;
        if (!kind) continue;
        const at =
          Date.parse(r.gameResult?.finishedAt) ||
          Date.parse(r.day + "T12:00:00");
        const e = {
          id: game ? "legacy-" + index : r.day + "." + kind,
          day: r.day,
          kind,
          at,
          seconds: game ? Number(r.gameResult?.elapsedSeconds || 0) : 0,
          ...(game ? { game } : {}),
        } as Event;
        if (valid(e)) rows.push(e);
      }
  } catch {
    /* Damaged legacy records do not block an upgrade. */
  }
  return unique(rows);
}
