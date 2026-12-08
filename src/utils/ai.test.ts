import { afterEach, describe, expect, it, vi } from "vitest";
import { analysisPayload, requestAnalysis } from "./ai";
import type { Session } from "../types";

function fixture(): Session {
  return {
    id: "ai",
    ratingScale: "preference-v1",
    version: "1",
    mode: "full",
    scope: { gender: "all", era: "all" },
    index: 0,
    startedAt: "2026-12-08T00:00:00Z",
    people: ["goat", "dislike", "unknown", "skipped", "missing"].map((id) => ({
      id,
      name_ja: id,
    })),
    answers: { goat: 0, dislike: 3, unknown: 4, skipped: null },
  };
}
afterEach(() => vi.unstubAllGlobals());
describe("AI 分析客户端", () => {
  it("自定义文字与固定选项同时发送，保持原始文本", () => {
    const s = fixture();
    s.answers.goat = "有时很喜欢，有时又出戏";
    expect(analysisPayload(s)?.answers).toContainEqual({
      id: "goat",
      value: "有时很喜欢，有时又出戏",
    });
  });
  it("发送原始选项，保留 GOAT 与不熟，排除跳过、未回答和未知题目", () => {
    const session = fixture();
    session.answers.outside = 1;
    expect(analysisPayload(session)?.answers).toEqual([
      { id: "dislike", value: 3 },
      { id: "goat", value: 0 },
      { id: "unknown", value: 4 },
    ]);
    delete session.ratingScale;
    expect(analysisPayload(session)).toBeNull();
  });
  it("识别只有静态网页的部署，不把 HTML 当 AI 文本", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response("<html>app</html>", {
            headers: { "Content-Type": "text/html" },
          }),
      ),
    );
    await expect(
      requestAnalysis(
        analysisPayload(fixture())!,
        new AbortController().signal,
      ),
    ).rejects.toThrow("Cloudflare Worker");
  });
  it("返回模型正文并保留服务端可读错误", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ text: "本命雷达启动。" })),
    );
    expect(
      await requestAnalysis(
        analysisPayload(fixture())!,
        new AbortController().signal,
      ),
    ).toBe("本命雷达启动。");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({ error: "吐槽机过热了" }, { status: 429 }),
      ),
    );
    await expect(
      requestAnalysis(
        analysisPayload(fixture())!,
        new AbortController().signal,
      ),
    ).rejects.toThrow("吐槽机过热了");
  });
});
