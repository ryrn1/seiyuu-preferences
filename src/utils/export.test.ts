import { describe, it, expect } from "vitest";
import { scoreText } from "./export";
import type { Session } from "../types";

function session(answers: Session["answers"]): Session {
  return {
    id: "txt-test",
    version: "1",
    mode: "full",
    scope: { gender: "all", era: "all" },
    index: 0,
    startedAt: "2026-12-07T12:00:00Z",
    people: [
      { id: "a", name_ja: "松岡 禎丞" },
      { id: "b", name_ja: "早見 沙織" },
      { id: "c", name_ja: "内田 真礼" },
      { id: "d", name_ja: "釘宮 理恵" },
    ],
    answers,
  };
}

describe("声优分数 TXT", () => {
  it("按题目顺序输出姓名与分数，保留零分", () => {
    const text = scoreText(session({ b: 5, a: 0, c: 2, d: 4 }));
    expect(
      text.startsWith(
        "声优\t分数（0–5）\r\n松岡 禎丞\t0\r\n早見 沙織\t5\r\n内田 真礼\t2\r\n釘宮 理恵\t4\r\n",
      ),
    ).toBe(true);
    expect(text).toContain("评分标准（个人熟悉度自评）\r\n");
    expect(text).toContain("0 分｜完全不认识：从未听说过这位声优。\r\n");
    expect(text).toContain(
      "5 分｜深度关注：长期关注作品、职业经历、广播或演出等活动。\r\n",
    );
    expect(text.match(/[0-5] 分｜/g)).toHaveLength(6);
  });
  it("跳过与未回答有明确标记，不转成零分", () => {
    const text = scoreText(session({ a: null, b: 3 }));
    expect(text).toContain("松岡 禎丞\t已跳过\r\n");
    expect(text).toContain("早見 沙織\t3\r\n");
    expect(text).toContain("内田 真礼\t未回答\r\n");
    expect(text).toContain("已跳过、未回答不计为零分，不参与有效评分统计。");
  });
  it("导出修改后的最新答案", () => {
    const s = session({ a: 1 });
    s.answers.a = 4;
    expect(scoreText(s)).toContain("松岡 禎丞\t4\r\n");
  });
  it("姓名中的制表与换行不会破坏一人一行结构", () => {
    const s = session({ a: 2 });
    s.people = [{ id: "a", name_ja: "测试\t声优\n姓名" }];
    expect(
      scoreText(s).startsWith("声优\t分数（0–5）\r\n测试 声优 姓名\t2\r\n"),
    ).toBe(true);
  });
});
