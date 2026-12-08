import topics from "../data/topic-memberships.json";
import { filterBank, type Bank } from "../config/banks";
import type { Seiyuu } from "../types";

const credits = new Map<
  string,
  { group: string; role: string; source: string }[]
>();
for (const topic of Object.values(topics)) {
  for (const { id, ...credit } of topic.members) {
    const list = credits.get(id) ?? [];
    list.push(credit);
    credits.set(id, list);
  }
}
export function topicCredits(id: string) {
  return credits.get(id) ?? [];
}
const normalize = (text: string) =>
  text.normalize("NFKC").replace(/\s/g, "").toLocaleLowerCase();
export function filterCatalog(
  data: Seiyuu[],
  bank: Bank,
  gender: string,
  query: string,
) {
  const term = normalize(query);
  return filterBank(data, bank).filter(
    (p) =>
      (gender === "all" || p.gender === gender) &&
      (!term ||
        normalize(
          [
            p.name_ja,
            p.name_zh,
            p.name_romaji,
            ...(p.representative_works ?? []),
            ...(p.representative_roles ?? []),
            ...topicCredits(p.id).flatMap((credit) => [
              credit.group,
              credit.role,
            ]),
          ]
            .filter(Boolean)
            .join(" "),
        ).includes(term)),
  );
}
