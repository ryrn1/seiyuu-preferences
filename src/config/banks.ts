import type { Seiyuu } from "../types";
import memberships from "../data/topic-memberships.json";

export const BANKS = {
  core: { name: "常规精选", description: "经典与近年动画的常见面孔" },
  extended: { name: "动画／游戏拓展", description: "想多认识一些声优时再选" },
  imas: { name: "偶像大师专题", description: "灰姑娘、闪耀色彩、百万、学园等" },
  bangdream: {
    name: "BanG Dream! 专题",
    description: "Poppin’Party、MyGO、Ave Mujica 等",
  },
  lovelive: {
    name: "Love Live! 专题",
    description: "μ’s、Aqours、虹咲、Liella!、莲之空等",
  },
  all: { name: "全部题库", description: "去重总库，跨企划声优只算一次" },
} as const;
export type Bank = keyof typeof BANKS;
const topicIds = {
  bangdream: new Set<string>(memberships.bangdream.members.map((p) => p.id)),
  lovelive: new Set<string>(memberships.lovelive.members.map((p) => p.id)),
};
// Editorial additions to the earlier core list; not a popularity ranking.
const CORE_ADDITIONS = new Set(
  `石川由依|M・A・O|朴璐美|斎賀みつき|平野綾|喜多村英梨|井澤詩織|古賀葵|楠木ともり|羊宮妃那|宮本侑芽|花守ゆみり|大空直美|諸星すみれ|木野日菜|久野美咲|丹下桜|椎名へきる|宮村優子|矢島晶子|柚木涼香|田村睦心|大本眞基子|根谷美智子`.split(
    "|",
  ),
);
export function personBank(person: Seiyuu): Exclude<Bank, "all"> {
  if (person.tags?.includes("专题新增")) {
    if (person.tags.includes("BanG Dream!")) return "bangdream";
    if (person.tags.includes("Love Live!")) return "lovelive";
  }
  if (person.tags?.includes("アイドルマスター")) return "imas";
  if (
    person.curation?.priority === 1 ||
    person.gender === "男性" ||
    CORE_ADDITIONS.has(person.name_ja.normalize("NFKC").replace(/\s/g, ""))
  )
    return "core";
  return "extended";
}
export function filterBank(data: Seiyuu[], bank: Bank) {
  return data.filter((person) => belongsToBank(person, bank));
}
export function belongsToBank(person: Seiyuu, bank: Bank) {
  if (bank === "all") return true;
  if (bank === "bangdream" || bank === "lovelive")
    return topicIds[bank].has(person.id);
  return personBank(person) === bank;
}
