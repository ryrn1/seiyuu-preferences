import people from "../src/data/seiyuu.json";
import { LEVELS } from "../src/config/scoring";
import { SYSTEM_PROMPT } from "./prompt";
import { isCustomAnswer } from "../src/utils/answers";
import { BANKS, belongsToBank, type Bank } from "../src/config/banks";

export interface Env {
  DEEPSEEK_API_KEY?: string;
  DEEPSEEK_MODEL?: string;
  ASSETS: { fetch(request: Request): Promise<Response> };
  AI_RATE_LIMIT?: {
    limit(input: { key: string }): Promise<{ success: boolean }>;
  };
}
const catalog = new Map(people.map((person) => [person.id, person]));
const MAX_BODY = 512 * 1024;
function json(
  body: unknown,
  status = 200,
  headers: Record<string, string> = {},
) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store", ...headers },
  });
}
async function readBody(request: Request) {
  if (!request.body) throw new Error("empty");
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY) {
        await reader.cancel();
        throw new Error("large");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  return JSON.parse(new TextDecoder().decode(bytes)) as unknown;
}
export function prepareInput(value: unknown) {
  if (!value || typeof value !== "object") return null;
  const input = value as {
    ratingScale?: unknown;
    answers?: unknown;
    bank?: unknown;
  };
  if (
    input.bank !== undefined &&
    (typeof input.bank !== "string" || !Object.hasOwn(BANKS, input.bank))
  )
    return null;
  const bank = (input.bank ?? "all") as Bank;
  if (
    input.ratingScale !== "preference-v1" ||
    !Array.isArray(input.answers) ||
    !input.answers.length ||
    input.answers.length > catalog.size
  )
    return null;
  const ids = new Set<string>();
  const choices: {
    name: string;
    rating: string;
    comment?: string;
    credits?: string[];
  }[] = [];
  const counts = Object.fromEntries(LEVELS.map((level) => [level.name, 0]));
  counts["自定义"] = 0;
  for (const row of input.answers) {
    if (
      !row ||
      typeof row !== "object" ||
      typeof row.id !== "string" ||
      !(
        isCustomAnswer(row.value) ||
        (typeof row.value === "number" &&
          Number.isInteger(row.value) &&
          row.value >= 0 &&
          row.value < LEVELS.length)
      ) ||
      ids.has(row.id)
    )
      return null;
    const person = catalog.get(row.id);
    if (!person) return null;
    if (!belongsToBank(person, bank)) return null;
    ids.add(row.id);
    const custom = isCustomAnswer(row.value);
    const rating = custom ? "自定义" : LEVELS[row.value].name;
    counts[rating]++;
    choices.push({
      name: person.name_ja,
      rating,
      ...(custom ? { comment: row.value.trim() } : {}),
      ...(row.value !== 4 && "curation" in person && person.curation
        ? {
            credits: person.curation.credits
              .slice(0, 2)
              .map((credit) => `${credit.work} / ${credit.role}`),
          }
        : {}),
    });
  }
  return { total: choices.length, counts, choices, scope: BANKS[bank].name };
}
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(request);
    if (url.pathname !== "/api/analyze")
      return json({ error: "接口不存在。" }, 404);
    if (request.method !== "POST")
      return json({ error: "请使用 POST 请求。" }, 405, { Allow: "POST" });
    const origin = request.headers.get("Origin");
    if (origin && origin !== url.origin)
      return json({ error: "仅支持从本站发起分析。" }, 403);
    if (
      !request.headers
        .get("Content-Type")
        ?.toLowerCase()
        .startsWith("application/json")
    )
      return json({ error: "请求格式需要为 JSON。" }, 415);
    if (Number(request.headers.get("Content-Length")) > MAX_BODY)
      return json({ error: "喜好表过大。" }, 413);
    let input;
    try {
      input = prepareInput(await readBody(request));
    } catch (error) {
      return json(
        {
          error:
            error instanceof Error && error.message === "large"
              ? "喜好表过大。"
              : "喜好表格式有误。",
        },
        error instanceof Error && error.message === "large" ? 413 : 400,
      );
    }
    if (!input)
      return json(
        { error: "请至少填写一位声优，且只提交当前题库中的五档选择。" },
        400,
      );
    if (!env.DEEPSEEK_API_KEY?.trim())
      return json(
        { error: "站长还没配置 DeepSeek API Key，喜好表仍可正常使用。" },
        503,
      );
    if (!env.AI_RATE_LIMIT)
      return json({ error: "AI 服务部署尚未完成，请配置请求频率限制。" }, 503);
    try {
      const limit = await env.AI_RATE_LIMIT.limit({
        key: `analyze:${request.headers.get("CF-Connecting-IP") || "local"}`,
      });
      if (!limit.success)
        return json({ error: "吐槽机过热了，等一分钟再来。" }, 429, {
          "Retry-After": "60",
        });
    } catch {
      return json({ error: "吐槽机暂时没准备好，请稍后重试。" }, 503);
    }
    try {
      const response = await fetch(
        "https://api.deepseek.com/chat/completions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${env.DEEPSEEK_API_KEY.trim()}`,
          },
          signal: AbortSignal.timeout(85000),
          body: JSON.stringify({
            model: env.DEEPSEEK_MODEL?.trim() || "deepseek-flash",
            messages: [
              { role: "system", content: SYSTEM_PROMPT },
              { role: "user", content: JSON.stringify(input) },
            ],
            thinking: { type: "disabled" },
            stream: false,
            max_tokens: 2200,
          }),
        },
      );
      if (!response.ok) {
        const messages: Record<number, string> = {
          401: "DeepSeek 密钥配置有误，请联系站长。",
          402: "DeepSeek 余额不足，请联系站长。",
          429: "DeepSeek 正在排队，请稍后重试。",
        };
        return json(
          {
            error:
              messages[response.status] ||
              "DeepSeek 暂时无法完成吐槽，请稍后重试。",
          },
          response.status === 429 ? 429 : 502,
        );
      }
      const data = (await response.json()) as {
        choices?: { finish_reason?: string; message?: { content?: unknown } }[];
      };
      const choice = data.choices?.[0];
      const content = choice?.message?.content;
      if (
        typeof content !== "string" ||
        !content.trim() ||
        content.length > 20000 ||
        choice?.finish_reason === "length"
      )
        return json({ error: "这次吐槽没写完整，请重新生成。" }, 502);
      return json({ text: content.trim() });
    } catch (error) {
      const timedOut =
        error instanceof Error &&
        ["AbortError", "TimeoutError"].includes(error.name);
      return json(
        {
          error: timedOut
            ? "吐槽机思考超时了，请稍后重试。"
            : "暂时连不上 DeepSeek，请稍后重试。",
        },
        timedOut ? 504 : 502,
      );
    }
  },
};
