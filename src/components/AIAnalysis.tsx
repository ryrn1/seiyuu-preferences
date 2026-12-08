import { useEffect, useRef, useState } from "react";
import { Sparkles, Copy } from "lucide-react";
import type { Session } from "../types";
import { analysisPayload, requestAnalysis } from "../utils/ai";
import { read, write } from "../utils/storage";

type Cached = { key: string; text: string };
export default function AIAnalysis({
  session,
  notify,
}: {
  session: Session;
  notify: (s: string) => void;
}) {
  const payload = analysisPayload(session);
  const key = `${session.id}:${JSON.stringify(payload)}`;
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const active = useRef<AbortController | null>(null);
  useEffect(() => {
    const cached = read<Cached | null>("ai:last-analysis", null);
    setText(
      cached?.key === key &&
        typeof cached.text === "string" &&
        cached.text.length <= 20000
        ? cached.text
        : "",
    );
    setError("");
    setBusy(false);
    return () => {
      active.current?.abort();
      active.current = null;
    };
  }, [key]);
  if (!payload) return null;
  async function generate() {
    if (!payload?.answers.length || active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    setError("");
    try {
      const content = await requestAnalysis(
        payload,
        AbortSignal.any([controller.signal, AbortSignal.timeout(100000)]),
      );
      if (active.current !== controller) return;
      setText(content);
      try {
        write("ai:last-analysis", { key, text: content });
      } catch {
        /* A full browser store must not discard the response. */
      }
    } catch (error) {
      if (active.current !== controller || controller.signal.aborted) return;
      setError(
        error instanceof Error && error.name === "TimeoutError"
          ? "吐槽机思考超时了，请稍后重试。"
          : error instanceof Error
            ? error.message
            : "AI 暂时掉线，请稍后重试。",
      );
    } finally {
      if (active.current === controller) {
        active.current = null;
        setBusy(false);
      }
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      notify("AI 吐槽已复制");
    } catch {
      notify("复制失败，可以直接选中文字复制。");
    }
  }
  return (
    <section className="ai-panel" aria-labelledby="ai-title">
      <div className="ai-heading">
        <Sparkles size={22} />
        <div>
          <h2 id="ai-title">AI 审判席</h2>
          <p>把喜好表交给 DeepSeek，看看你的本命雷达有多离谱。</p>
        </div>
      </div>
      <div className="ai-actions">
        <button
          className="button primary"
          disabled={busy || !payload.answers.length}
          onClick={generate}
        >
          {busy
            ? "损友正在组织语言…"
            : text
              ? "再吐槽一版"
              : "让 DeepSeek 吐槽我的口味"}
        </button>
        {busy && (
          <button
            className="text-button"
            onClick={() => {
              active.current?.abort();
              active.current = null;
              setBusy(false);
            }}
          >
            停止等待
          </button>
        )}
        {text && (
          <button className="text-button" onClick={copy}>
            <Copy size={15} />
            复制吐槽
          </button>
        )}
      </div>
      <p className="ai-notice">
        点击后，会将已填写的声优、选项和自定义评价发送给
        DeepSeek；跳过与未回答不发送。
      </p>
      {!payload.answers.length && (
        <p className="muted">至少选择一位声优的喜好，再来接受损友审判。</p>
      )}
      {busy && (
        <p role="status">二次元损友正在翻你的本命名单，通常需要几十秒…</p>
      )}
      {error && (
        <p role="alert" className="ai-error">
          {error}
        </p>
      )}
      {text && <div className="ai-output">{text}</div>}
    </section>
  );
}
