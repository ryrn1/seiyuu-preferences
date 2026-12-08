import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Pause,
  LayoutList,
  Square,
  Check,
  SkipForward,
} from "lucide-react";
import type { Session } from "../types";
import { levelsFor, sessionLabel } from "../config/scoring";
import CustomAnswer from "../components/CustomAnswer";
import { isAnswered } from "../utils/answers";
export default function Quiz({
  session,
  onChange,
  onPause,
  onFinish,
}: {
  session: Session;
  onChange: (s: Session) => void;
  onPause: () => void;
  onFinish: () => void;
}) {
  const LEVELS = levelsFor(session);
  const preference = session.ratingScale === "preference-v1";
  const [list, setList] = useState(false),
    [review, setReview] = useState(false),
    [page, setPage] = useState(0),
    [transition, setTransition] = useState(false);
  const lock = useRef(false),
    timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const answered = session.people.filter((p) =>
      isAnswered(session.answers[p.id]),
    ).length,
    visited = Object.keys(session.answers).length,
    person = session.people[session.index];
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  function go(index: number) {
    if (lock.current) return;
    onChange({
      ...session,
      index: Math.max(0, Math.min(index, session.people.length - 1)),
    });
  }
  function answer(value: number | string | null, id = person.id) {
    if (lock.current) return;
    if (list) {
      onChange({ ...session, answers: { ...session.answers, [id]: value } });
      return;
    }
    lock.current = true;
    setTransition(true);
    const next = { ...session, answers: { ...session.answers, [id]: value } };
    onChange(next);
    timer.current = setTimeout(() => {
      onChange({
        ...next,
        index: Math.min(session.index + 1, session.people.length - 1),
      });
      if (session.index === session.people.length - 1) setReview(true);
      lock.current = false;
      setTransition(false);
    }, 280);
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        e.repeat ||
        list ||
        review ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        (e.target as HTMLElement).closest("input,select,textarea")
      )
        return;
      if ((preference ? /^[1-5]$/ : /^[0-5]$/).test(e.key)) {
        e.preventDefault();
        answer(Number(e.key) - (preference ? 1 : 0));
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        go(session.index - 1);
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        go(session.index + 1);
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  const missing = session.people
    .map((p, i) => ({ ...p, i }))
    .filter(
      (p) =>
        session.answers[p.id] === null || session.answers[p.id] === undefined,
    );
  return (
    <div className={`quiz-page ${preference ? "preference-quiz" : ""}`}>
      <div className="quiz-heading">
        <button className="text-button" onClick={onPause}>
          <Pause size={16} /> 暂停并保存
        </button>
        <span>{sessionLabel(session)}</span>
        <button
          className="text-button"
          onClick={() => {
            setList(!list);
            setPage(Math.floor(session.index / 15));
          }}
        >
          {list ? <Square size={16} /> : <LayoutList size={16} />}{" "}
          {list ? "单题模式" : "列表模式"}
        </button>
      </div>
      <div className="quiz-progress-meta">
        <span>
          已填写 <b>{answered}</b> / {session.people.length}{" "}
          <small>· 已记录 {visited} 位</small>
        </span>
        <b>{Math.round((answered / session.people.length) * 100)}%</b>
      </div>
      <div className="progress">
        <div
          style={{ width: `${(answered / session.people.length) * 100}%` }}
        />
      </div>
      {list ? (
        <div className="panel list-quiz">
          <h2>按你的第一直觉选择</h2>
          <p className="muted">
            {preference
              ? "按个人感受选择评价；未选中的声优仍为未回答。"
              : "数字 0–5 分别对应完全不认识至深度关注；空心为未回答。"}
          </p>
          {session.people.slice(page * 15, page * 15 + 15).map((p) => (
            <div className="quiz-list-item" key={p.id}>
              <div className="quiz-list-row">
                <span>
                  <b>{p.name_ja}</b>
                  <small>{p.name_romaji}</small>
                </span>
                <div>
                  {LEVELS.map((l, i) => (
                    <button
                      aria-label={`${p.name_ja}：${l.name}`}
                      title={`${l.name}：${l.description}`}
                      className={session.answers[p.id] === i ? "active" : ""}
                      onClick={() => answer(i, p.id)}
                      key={i}
                    >
                      {preference ? l.name : i}
                    </button>
                  ))}
                  <button
                    aria-label={`${p.name_ja}：跳过`}
                    title="跳过"
                    className={session.answers[p.id] === null ? "active" : ""}
                    onClick={() => answer(null, p.id)}
                  >
                    −
                  </button>
                </div>
              </div>
              {preference && (
                <CustomAnswer
                  compact
                  key={`${p.id}:${String(session.answers[p.id])}`}
                  value={session.answers[p.id]}
                  onSave={(text) => answer(text, p.id)}
                />
              )}
            </div>
          ))}
          <div className="pagination">
            <button disabled={!page} onClick={() => setPage(page - 1)}>
              上一页
            </button>
            <span>
              {page + 1} / {Math.ceil(session.people.length / 15)}
            </span>
            <button
              disabled={(page + 1) * 15 >= session.people.length}
              onClick={() => setPage(page + 1)}
            >
              下一页
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className={`question ${transition ? "transition" : ""}`}>
            <div className="kicker">
              VOICE {String(session.index + 1).padStart(3, "0")} /{" "}
              {String(session.people.length).padStart(3, "0")}
            </div>
            <h1>{person.name_ja}</h1>
            {person.name_zh && <p>{person.name_zh}</p>}
            <div className="romaji">{person.name_romaji}</div>
            <p>
              {preference
                ? "这位声优，在你心里是哪一档？"
                : "你对这位声优有多熟悉？"}
            </p>
          </div>
          <div
            className={`answer-grid ${preference ? "preference-options" : ""}`}
          >
            {LEVELS.map((l, i) => (
              <button
                key={i}
                className={`answer-card ${session.answers[person.id] === i ? "chosen" : ""}`}
                disabled={transition}
                onClick={() => answer(i)}
              >
                <span className="keycap">{i + (preference ? 1 : 0)}</span>
                <span>
                  <b>{l.name}</b>
                  <small>{l.description}</small>
                </span>
                {session.answers[person.id] === i && <Check size={17} />}
              </button>
            ))}
          </div>
          {preference && (
            <CustomAnswer
              key={`${person.id}:${String(session.answers[person.id])}`}
              value={session.answers[person.id]}
              disabled={transition}
              onSave={(text) => answer(text)}
            />
          )}
          <div className="quiz-controls">
            <button
              className="text-button"
              disabled={transition || session.index === 0}
              onClick={() => go(session.index - 1)}
            >
              <ArrowLeft size={16} /> 上一位
            </button>
            <span className="desktop-hint">
              键盘 {preference ? "1–5" : "0–5"} 选择 · ← → 切换
            </span>
            <button
              className="text-button"
              disabled={transition}
              onClick={() => answer(null)}
            >
              跳过此题 <SkipForward size={16} />
            </button>
          </div>
        </>
      )}
      <div className="quiz-bottom">
        <span>
          <span className="tiny-dot" /> 进度自动保存于此设备
        </span>
        <button
          className="button secondary"
          disabled={transition}
          onClick={() => setReview(true)}
        >
          检查并保存喜好表 <ArrowRight size={16} />
        </button>
      </div>
      {review && (
        <div className="modal-backdrop">
          <section
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="review-title"
          >
            <div className="kicker">ONE LAST LOOK</div>
            <h2 id="review-title">检查你的喜好表</h2>
            <p>
              有效回答 {answered} 位；跳过{" "}
              {
                session.people.filter((p) => session.answers[p.id] === null)
                  .length
              }{" "}
              位；未回答{" "}
              {
                session.people.filter(
                  (p) => session.answers[p.id] === undefined,
                ).length
              }{" "}
              位。
            </p>
            <p className="muted">
              不熟表示暂时无法评价，跳过与未回答会分别保留。
              {!answered
                ? "暂无有效回答，你可以稍后继续填写。"
                : "你可以补充答案，也可以直接保存喜好表。"}
            </p>
            <div className="missing-list">
              {missing.slice(0, 30).map((p) => (
                <button
                  key={p.id}
                  onClick={() => {
                    onChange({ ...session, index: p.i });
                    setList(false);
                    setReview(false);
                  }}
                >
                  {p.name_ja}{" "}
                  <span>
                    {session.answers[p.id] === null ? "已跳过" : "未回答"}
                  </span>
                </button>
              ))}
              {missing.length > 30 && (
                <p>另有 {missing.length - 30} 位，可在列表模式检查。</p>
              )}
            </div>
            <div className="modal-actions">
              <button
                className="button secondary"
                onClick={() => setReview(false)}
              >
                继续作答
              </button>
              <button className="button primary" onClick={onFinish}>
                保存喜好表 <ArrowRight size={16} />
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
