import { useRef } from "react";
import {
  Download,
  Upload,
  Trash2,
  ArrowUpRight,
  FileClock,
} from "lucide-react";
import type { Session } from "../types";
import { exportJSON, exportTXT } from "../utils/export";
import { validateSession } from "../utils/storage";
import { sessionLabel } from "../config/scoring";
import { isAnswered } from "../utils/answers";
import { BANKS } from "../config/banks";
export default function History({
  sessions,
  current,
  onOpen,
  onDelete,
  onImport,
  onClear,
  notify,
}: {
  sessions: Session[];
  current: Session | null;
  onOpen: (s: Session) => void;
  onDelete: (id: string) => void;
  onImport: (s: Session[]) => void;
  onClear: () => void;
  notify: (s: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  async function imported(file: File | undefined) {
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      notify("导入文件不能超过 20 MB");
      return;
    }
    try {
      const raw = JSON.parse(await file.text());
      if (
        raw.format !== "seiyuu-atlas" ||
        raw.version !== 1 ||
        !Array.isArray(raw.sessions) ||
        !raw.sessions.length ||
        raw.sessions.length > 200 ||
        !raw.sessions.every(validateSession)
      )
        throw Error();
      onImport(raw.sessions);
      notify("记录导入成功，未完成喜好表可在首页继续");
    } catch {
      notify("导入失败：文件格式或答题数据无效");
    } finally {
      if (input.current) input.current.value = "";
    }
  }
  return (
    <div className="history-page">
      <div className="kicker">YOUR LOCAL COLLECTION</div>
      <h1>我的喜好表</h1>
      <div className="history-actions">
        <button
          className="button secondary"
          onClick={() => input.current?.click()}
        >
          <Upload size={16} /> 导入记录
        </button>
        <input
          hidden
          ref={input}
          type="file"
          accept="application/json,.json"
          onChange={(e) => imported(e.target.files?.[0])}
        />
        <button
          className="button secondary"
          disabled={!sessions.length && !current}
          onClick={() =>
            exportJSON([
              ...sessions,
              ...(current && !current.completedAt ? [current] : []),
            ])
          }
        >
          <Download size={16} /> 导出全部记录
        </button>
        <button
          className="text-button danger"
          onClick={() => {
            if (
              window.confirm(
                "清空此网站在当前浏览器中的所有记录、进度和设置？此操作无法撤销，建议先导出。",
              )
            )
              onClear();
          }}
        >
          <Trash2 size={15} /> 清空本地数据
        </button>
      </div>
      <div className="history-list">
        {!sessions.length ? (
          <div className="panel empty-state">
            <FileClock size={36} />
            <h3>还没有喜好表</h3>
            <p>完成喜好表后，记录会自动保存在这里。</p>
          </div>
        ) : (
          sessions.map((s) => {
            const answered = s.people.filter((p) =>
              isAnswered(s.answers[p.id]),
            ).length;
            return (
              <div className="history-card" key={s.id}>
                <div className="history-date">
                  {new Date(s.completedAt || s.startedAt).toLocaleDateString(
                    "zh-CN",
                  )}
                  <span>
                    {s.scope.bank ? `${BANKS[s.scope.bank].name} · ` : ""}
                    {sessionLabel(s)}
                  </span>
                </div>
                <div className="history-info">
                  <h3>
                    {s.ratingScale === "preference-v1"
                      ? "声优喜好表"
                      : "旧版熟悉度记录"}
                  </h3>
                  <p>
                    {answered} / {s.people.length} 位已填写 · 题库 {s.version}
                  </p>
                </div>
                <button className="text-button" onClick={() => onOpen(s)}>
                  查看表格 <ArrowUpRight size={16} />
                </button>
                <button className="text-button" onClick={() => exportTXT(s)}>
                  导出 TXT <Download size={15} />
                </button>
                <button
                  className="icon-button danger"
                  aria-label="删除此记录"
                  onClick={() => {
                    if (window.confirm("删除这份本地记录？")) onDelete(s.id);
                  }}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
