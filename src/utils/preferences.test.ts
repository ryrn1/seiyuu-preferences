import { describe, expect, it } from "vitest";
import { LEVELS, levelsFor } from "../config/scoring";
import type { Session } from "../types";
import { scoreText } from "./export";
import { validateSession } from "./storage";

function fixture(): Session {
  return {
    id: "preferences",
    ratingScale: "preference-v1",
    version: "test",
    mode: "full",
    scope: { gender: "女性", era: "all" },
    index: 0,
    startedAt: "2026-12-08T00:00:00Z",
    people: Array.from({ length: 7 }, (_, i) => ({
      id: String(i),
      name_ja: `声优${i}`,
    })),
    answers: { "0": 0, "1": 1, "2": 2, "3": 3, "4": 4, "5": null },
  };
}
describe("五档喜好表", () => {
  it("TXT按档位归组，组内保留题目顺序，人数和空组明确", () => {
    const s = fixture();
    s.answers = {
      "0": 4,
      "1": 0,
      "2": 1,
      "3": 0,
      "4": "很有辨识度",
      "5": null,
    };
    const text = scoreText(s).split("评价标准（个人偏好）")[0];
    expect(text).toContain("【GOAT｜2人】\r\n声优1\tGOAT\r\n声优3\tGOAT\r\n");
    expect(text).toContain("【无感｜0人】\r\n（暂无）\r\n");
    const headings = [
      "GOAT｜2人",
      "喜欢｜1人",
      "无感｜0人",
      "配的什么东西｜0人",
      "不熟｜1人",
      "自定义评价｜1人",
      "已跳过｜1人",
      "未回答｜1人",
    ].map((label) => `【${label}】`);
    expect(text.match(/【[^】]+】/g)).toEqual(headings);
    for (let i = 0; i < s.people.length; i++)
      expect(text.split(`声优${i}\t`)).toHaveLength(2);
  });
  it("自定义评价可保存备份，TXT 正确保留多行与制表符而不破坏行结构", () => {
    const s = fixture();
    s.answers["0"] = "声音很好听\n但这个角色\t不喜欢";
    s.requestedCount = s.people.length;
    expect(validateSession(JSON.parse(JSON.stringify(s)))).toBe(true);
    const text = scoreText(s);
    expect(text).toContain(
      `声优0\t自定义：${JSON.stringify(s.answers["0"])}\r\n`,
    );
    expect(text).toContain("自定义评价");
    expect(validateSession({ ...s, answers: { "0": "  " } })).toBe(false);
    expect(validateSession({ ...s, answers: { "0": "字".repeat(301) } })).toBe(
      false,
    );
    expect(validateSession({ ...s, requestedCount: 0 })).toBe(false);
    delete s.ratingScale;
    expect(validateSession(s)).toBe(false);
  });
  it("五档顺序固定，TXT 导出评价名称、原始状态与完整选项说明", () => {
    expect(LEVELS.map((l) => l.name)).toEqual([
      "GOAT",
      "喜欢",
      "无感",
      "配的什么东西",
      "不熟",
    ]);
    const text = scoreText(fixture());
    LEVELS.forEach((level, i) => {
      expect(text).toContain(`声优${i}\t${level.name}\r\n`);
      expect(text).toContain(`${level.name}：${level.description}`);
    });
    expect(text).toContain("【已跳过｜1人】\r\n声优5\t已跳过\r\n");
    expect(text).toContain("【未回答｜1人】\r\n声优6\t未回答\r\n");
    expect(text.split("给 AI 的分析提示词")[0]).not.toMatch(
      /好感率|综合分|画像|分数（/,
    );
    expect(text).toContain("给 AI 的分析提示词（将整个文件交给 AI 即可）");
    expect(text).toContain("懂二次元的损友");
    expect(text).toContain("「不熟」不等于讨厌");
    expect(text).toContain("不编造我的观看经历");
    expect(text.replace(/\r\n/g, "")).not.toContain("\n");
  });
  it("新记录只接受五个选项，备份往返保留 GOAT 与不熟的独立值", () => {
    const s = fixture();
    const restored = JSON.parse(JSON.stringify(s));
    expect(validateSession(restored)).toBe(true);
    expect(restored).toEqual(s);
    expect(validateSession({ ...s, answers: { "0": 5 } })).toBe(false);
    expect(validateSession({ ...s, answers: { "0": -1 } })).toBe(false);
    expect(validateSession({ ...s, answers: { "0": 1.5 } })).toBe(false);
    expect(validateSession({ ...s, ratingScale: "unknown" })).toBe(false);
  });
  it("旧记录保留原来的六级含义，不套用五档偏好", () => {
    const old = fixture();
    delete old.ratingScale;
    old.answers = { "0": 5, "1": 0 };
    expect(validateSession(old)).toBe(true);
    expect(levelsFor(old)).toHaveLength(6);
    expect(scoreText(old)).toContain("声优0\t5\r\n声优1\t0\r\n");
    expect(scoreText(old)).toContain("5 分｜深度关注");
    expect(scoreText(old)).toContain("注意这是熟悉程度，不是喜好表");
    expect(scoreText(old)).not.toContain("本命雷达");
  });
});
