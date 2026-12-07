import { catalog } from "./catalog";
let recentIds: string[] = [];
export function clearRecent() {
  recentIds = [];
}
export function ids(key: string): string[] {
  if (key === "recent") return recentIds;
  try {
    const value = JSON.parse(localStorage.getItem("nb.library." + key) || "[]");
    return Array.isArray(value)
      ? value.filter((id) => catalog.some((c) => c.id === id))
      : [];
  } catch {
    return [];
  }
}
export function remember(key: string, value: string[]) {
  if (key === "recent") {
    recentIds = value;
    return;
  }
  try {
    localStorage.setItem("nb.library." + key, JSON.stringify(value));
  } catch {
    /* Current visit remains usable when browser storage is unavailable. */
  }
}
