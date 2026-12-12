import type { Credit, Session } from "../types";
import { levelsFor } from "../config/scoring";
import { isCustomAnswer } from "./answers";
import { BANKS } from "../config/banks";
const PREFIX = "seiyuu-atlas:";
export function read<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(PREFIX + key) || "null") ?? fallback;
  } catch {
    return fallback;
  }
}
export function write(key: string, value: unknown) {
  localStorage.setItem(PREFIX + key, JSON.stringify(value));
}
export function remove(key: string) {
  localStorage.removeItem(PREFIX + key);
}
export function clear() {
  Object.keys(localStorage)
    .filter((k) => k.startsWith(PREFIX))
    .forEach((k) => localStorage.removeItem(k));
}
function validCredits(value: unknown): value is Credit[] {
  return (
    Array.isArray(value) &&
    value.every(
      (c) =>
        c &&
        typeof c.work === "string" &&
        typeof c.role === "string" &&
        typeof c.source === "string",
    )
  );
}
export function validateSession(value: unknown): value is Session {
  if (!value || typeof value !== "object") return false;
  const s = value as Session;
  if (
    typeof s.id !== "string" ||
    (s.ratingScale !== undefined && s.ratingScale !== "preference-v1") ||
    !["quick", "standard", "full"].includes(s.mode) ||
    typeof s.version !== "string" ||
    !s.scope ||
    typeof s.scope.gender !== "string" ||
    typeof s.scope.era !== "string" ||
    !Array.isArray(s.people) ||
    !s.people.length ||
    s.people.length > 20000 ||
    !s.answers ||
    typeof s.answers !== "object" ||
    Array.isArray(s.answers) ||
    !Number.isInteger(s.index) ||
    s.index < 0 ||
    s.index >= s.people.length ||
    !Number.isFinite(Date.parse(s.startedAt)) ||
    (s.completedAt !== undefined && !Number.isFinite(Date.parse(s.completedAt)))
  )
    return false;
  if (
    s.requestedCount !== undefined &&
    (!Number.isInteger(s.requestedCount) ||
      s.requestedCount !== s.people.length)
  )
    return false;
  if (
    s.scope.bank !== undefined &&
    !(typeof s.scope.bank === "string" && Object.hasOwn(BANKS, s.scope.bank))
  )
    return false;
  const ids = new Set<string>();
  for (const p of s.people) {
    if (
      !p ||
      typeof p.id !== "string" ||
      !p.id ||
      ids.has(p.id) ||
      typeof p.name_ja !== "string" ||
      !p.name_ja
    )
      return false;
    ids.add(p.id);
    if (
      p.fields !== undefined &&
      (!Array.isArray(p.fields) ||
        !p.fields.every((x) => typeof x === "string"))
    )
      return false;
    for (const k of [
      "name_romaji",
      "name_zh",
      "gender",
      "generation",
      "agency",
    ] as const)
      if (p[k] !== undefined && typeof p[k] !== "string") return false;
    for (const key of [
      "representative_roles",
      "representative_works",
      "sources",
      "tags",
      "catalog_tags",
    ] as const) {
      if (
        p[key] !== undefined &&
        (!Array.isArray(p[key]) ||
          !p[key]!.every((value) => typeof value === "string"))
      )
        return false;
    }
    if (p.credits !== undefined && !validCredits(p.credits)) return false;
    if (p.curation !== undefined) {
      const c = p.curation;
      if (
        !c ||
        typeof c.policy !== "string" ||
        typeof c.checked_at !== "string" ||
        ![1, 2].includes(c.priority) ||
        !validCredits(c.credits ?? p.credits)
      )
        return false;
    }
    for (const k of ["birth_year", "debut_year", "popularity_tier"] as const)
      if (p[k] != null && typeof p[k] !== "number") return false;
  }
  return Object.entries(s.answers).every(
    ([id, v]) =>
      ids.has(id) &&
      (v === null ||
        (s.ratingScale === "preference-v1" && isCustomAnswer(v)) ||
        (typeof v === "number" &&
          Number.isInteger(v) &&
          v >= 0 &&
          v < levelsFor(s).length)),
  );
}
