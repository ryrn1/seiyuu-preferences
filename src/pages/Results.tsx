import { useState } from "react";
import { Download, Copy, ArrowRight } from "lucide-react";
import type { Session } from "../types";
import { levelsFor, sessionLabel } from "../config/scoring";
import { exportJSON, exportTXT, scoreText } from "../utils/export";
import AIAnalysis from "../components/AIAnalysis";
import { BANKS } from "../config/banks";

export default function Results({
  session,
  onHome,
  onRetest,
  notify,
}: {
  session: Session;
  onHome: () => void;
  onRetest: () => void;
  notify: (message: string) => void;
}) {
  const levels = levelsFor(session);
  const legacy = session.ratingScale !== "preference-v1";
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const normalize = (s: string) =>
    s.normalize("NFKC").replace(/\s/g, "").toLowerCase();
  const visible = session.people.filter((person) => {
    const value = session.answers[person.id];
    return (
      (filter === "all" ||
        (filter === "skipped"
          ? value === null
          : filter === "unanswered"
            ? value === undefined
            : filter === "custom"
              ? typeof value === "string"
              : value === Number(filter))) &&
      [person.name_ja, person.name_zh, person.name_romaji].some(
        (name) => name && normalize(name).includes(normalize(search)),
      )
    );
  });
  async function copy() {
    try {
      await navigator.clipboard.writeText(scoreText(session));
      notify("喜好表已复制");
    } catch {
      notify("复制失败，请使用 TXT 导出");
    }
  }
  return (
    <div className="results-page">
      <div className="results-toolbar">
        <button className="text-button" onClick={onHome}>
          ← 返回首页
        </button>
        <span>
          {new Date(
            session.completedAt || session.startedAt,
          ).toLocaleDateString("zh-CN")}{" "}
          · {session.scope.bank ? `${BANKS[session.scope.bank].name} · ` : ""}
          {sessionLabel(session)}
        </span>
      </div>
      <h1>{legacy ? "旧版熟悉度记录" : "我的声优喜好表"}</h1>
      {legacy && (
        <p className="muted">
          这是旧版六级熟悉度记录，保留原始选项；重新填写将使用五档喜好选项。
        </p>
      )}
      <div className="results-actions">
        <button className="button primary" onClick={() => exportTXT(session)}>
          <Download size={16} />
          导出 TXT
        </button>
        <button className="button secondary" onClick={copy}>
          <Copy size={16} />
          复制完整表格
        </button>
        <button
          className="button secondary"
          onClick={() => exportJSON([session])}
        >
          备份 JSON
        </button>
        <button className="text-button" onClick={onRetest}>
          重新填写 <ArrowRight size={16} />
        </button>
      </div>
      {!legacy && import.meta.env.VITE_ENABLE_AI !== "false" && <AIAnalysis session={session} notify={notify} />}
      <div className="results-filters">
        <input
          type="search"
          aria-label="搜索声优"
          placeholder="搜索声优姓名"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          aria-label="筛选喜好"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="all">全部选项</option>
          {levels.map((level, i) => (
            <option key={level.name} value={i}>
              {level.name}
            </option>
          ))}
          {!legacy && <option value="custom">自定义评价</option>}
          <option value="skipped">已跳过</option>
          <option value="unanswered">未回答</option>
        </select>
        <span>{visible.length} 位</span>
      </div>
      <div className="results-table">
        {visible.map((person) => {
          const value = session.answers[person.id];
          const level = typeof value === "number" ? levels[value] : undefined;
          return (
            <div key={person.id} className="results-row">
              <b>{person.name_ja}</b>
              <span
                className={
                  typeof value === "string" ? "custom-rating-text" : ""
                }
                style={{ borderColor: level?.color }}
              >
                {typeof value === "string"
                  ? `自定义：${value}`
                  : (level?.name ?? (value === null ? "已跳过" : "未回答"))}
              </span>
            </div>
          );
        })}
      </div>
      {!visible.length && <p className="muted">没有匹配的声优。</p>}
    </div>
  );
}
