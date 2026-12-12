export const LEVELS = [
  {
    name: "GOAT",
    description:
      "本命级别。对声音、演技或声优本人有强烈偏爱，会主动关注新作品、广播、演出等活动。",
    color: "#d49b42",
  },
  {
    name: "喜欢",
    description:
      "对声音或演技有明确好感，看到她出现在配音名单中会增加对作品的期待。",
    color: "#608777",
  },
  {
    name: "无感",
    description: "认识这位声优，也听过她的配音，但没有特别的好感或反感。",
    color: "#8c9b96",
  },
  {
    name: "配的什么东西",
    description:
      "有足够的接触经历，但确实不喜欢她的声线、演技或表演方式，甚至影响观看体验。",
    color: "#ba7767",
  },
  {
    name: "不熟",
    description:
      "没有接触过足够多的作品，或者无法将声音与本人对应，暂时无法评价。",
    color: "#b7beb5",
  },
];
// Sessions without ratingScale keep the original familiarity scale.
export const LEGACY_LEVELS = [
  { name: "完全不认识", description: "从未听说过这位声优。", color: "#b7beb5" },
  {
    name: "略有耳闻",
    description: "听说过名字，但不了解具体信息。",
    color: "#a4b8a8",
  },
  {
    name: "基本认识",
    description: "能想起至少一个配音角色或参与作品。",
    color: "#7e9e8c",
  },
  {
    name: "比较熟悉",
    description: "了解多部作品、角色或配音风格。",
    color: "#608777",
  },
  {
    name: "非常熟悉",
    description: "熟悉主要作品和声音特点，通常能辨认声音。",
    color: "#406f60",
  },
  {
    name: "深度关注",
    description: "长期关注作品、职业经历、广播或演出等活动。",
    color: "#275347",
  },
];
export function levelsFor(session: { ratingScale?: string }) {
  return session.ratingScale === "preference-v1" ? LEVELS : LEGACY_LEVELS;
}
export const MODES = {
  quick: {
    name: "快速填写",
    count: 30,
    subtitle: "从熟悉的声音开始",
    description: "以精选声优为起点，轻松探索你的认知版图。",
  },
  standard: {
    name: "标准填写",
    count: 60,
    subtitle: "看见更完整的自己",
    description: "兼顾不同群体，填写更多声优的喜好。",
  },
  full: {
    name: "全部填写",
    count: Infinity,
    subtitle: "每一种声音，都值得被听见",
    description: "遍历当前题库，绘制你的完整声优认知图谱。",
  },
};
export const DATABASE_VERSION = "2026.12.12-credits.9";
export function sessionLabel(session: {
  mode: keyof typeof MODES;
  requestedCount?: number;
}) {
  return session.requestedCount !== undefined
    ? `自选 ${session.requestedCount} 位`
    : MODES[session.mode].name;
}
