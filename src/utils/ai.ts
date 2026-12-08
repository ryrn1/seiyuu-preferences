import type { Session } from "../types";
import { isCustomAnswer } from "./answers";

export function analysisPayload(session: Session) {
  if (session.ratingScale !== "preference-v1") return null;
  return {
    ratingScale: "preference-v1" as const,
    bank: session.scope.bank ?? "all",
    answers: session.people
      .flatMap<{ id: string; value: number | string }>((person) => {
        const value = session.answers[person.id];
        return isCustomAnswer(value) ||
          (typeof value === "number" &&
            Number.isInteger(value) &&
            value >= 0 &&
            value < 5)
          ? [{ id: person.id, value }]
          : [];
      })
      .sort((a, b) => a.id.localeCompare(b.id)),
  };
}

export async function requestAnalysis(
  payload: NonNullable<ReturnType<typeof analysisPayload>>,
  signal: AbortSignal,
) {
  const response = await fetch("/api/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal,
  });
  if (!response.headers.get("Content-Type")?.includes("application/json"))
    throw new Error(
      "当前部署还没有 AI 接口，请先部署配套的 Cloudflare Worker。",
    );
  let data: { text?: unknown; error?: unknown };
  try {
    data = await response.json();
  } catch {
    throw new Error("AI 返回格式异常，请稍后重试。");
  }
  if (!response.ok)
    throw new Error(
      typeof data.error === "string"
        ? data.error
        : "吐槽机暂时掉线了，请稍后重试。",
    );
  if (
    typeof data.text !== "string" ||
    !data.text.trim() ||
    data.text.length > 20000
  )
    throw new Error("这次没有收到完整吐槽，请重试。");
  return data.text;
}
