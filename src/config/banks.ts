import type { Seiyuu } from "../types";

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
export const CATALOG_TAGS = Object.keys(BANKS).filter(
  (key): key is Exclude<Bank, "all"> => key !== "all",
);
export function personTags(person: Seiyuu) {
  return CATALOG_TAGS.filter((tag) => person.catalog_tags?.includes(tag));
}
export function filterBank(data: Seiyuu[], bank: Bank) {
  return data.filter((person) => belongsToBank(person, bank));
}
export function belongsToBank(person: Seiyuu, bank: Bank) {
  if (bank === "all") return true;
  return person.catalog_tags?.includes(bank) ?? false;
}
