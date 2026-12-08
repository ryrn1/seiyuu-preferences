import {
  ArrowUpRight,
  ArrowRight,
  Zap,
  Layers3,
  Orbit,
  Check,
  ChevronDown,
} from "lucide-react";
import { useState } from "react";
import type { Mode, Seiyuu, Session } from "../types";
import { MODES } from "../config/scoring";
import { BANKS, filterBank, type Bank } from "../config/banks";
export default function Home({
  data,
  initialBank = "core",
  current,
  onStart,
  onResume,
  onHistory,
  onAbout,
}: {
  data: Seiyuu[];
  initialBank?: Bank;
  current: Session | null;
  onStart: (
    mode: Mode,
    gender: string,
    era: string,
    count?: number,
    bank?: Bank,
  ) => void;
  onResume: () => void;
  onHistory: () => void;
  onAbout: () => void;
}) {
  const [mode, setMode] = useState<Mode>("quick"),
    [gender, setGender] = useState("all"),
    [era, setEra] = useState("all"),
    [advanced, setAdvanced] = useState(false),
    [customCount, setCustomCount] = useState(""),
    [bank, setBank] = useState<Bank>(initialBank);
  const bankData = filterBank(data, bank);
  const eras = [
    ...new Set(
      bankData.flatMap((p) =>
        p.debut_year
          ? [String(Math.floor(p.debut_year / 10) * 10)]
          : p.generation
            ? [p.generation]
            : [],
      ),
    ),
  ].sort();
  const available = bankData.filter(
    (p) =>
      (gender === "all" || p.gender === gender) &&
      (era === "all" ||
        String(
          p.debut_year ? Math.floor(p.debut_year / 10) * 10 : p.generation,
        ) === era),
  ).length;
  const countValid =
    customCount === "" ||
    (Number.isInteger(Number(customCount)) &&
      Number(customCount) >= 1 &&
      Number(customCount) <= available);
  const count = countValid
      ? Math.min(
          customCount === "" ? MODES[mode].count : Number(customCount),
          available,
        )
      : 0,
    men = bankData.filter((p) => p.gender === "男性").length,
    women = bankData.filter((p) => p.gender === "女性").length;
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <h1>
            别装路人了，
            <br />
            <span>你的喜好有多离谱？</span>
          </h1>
          <div className="hero-actions">
            <button
              className="button primary"
              onClick={() =>
                document
                  .getElementById("modes")
                  ?.scrollIntoView({ behavior: "smooth" })
              }
            >
              开始填写 <ArrowRight size={17} />
            </button>
            <button className="text-button" onClick={onAbout}>
              了解填写方式 <ArrowUpRight size={15} />
            </button>
          </div>
        </div>
      </section>
      <section className="stats-strip">
        <div>
          <b>
            {data.length}
            <span> 位</span>
          </b>
          <p>当前收录声优</p>
        </div>
        <div>
          <b>
            {men}
            <span> 位</span>
            <i>/</i>
            {women}
            <span> 位</span>
          </b>
          <p>当前题库男性 / 女性</p>
        </div>
        <div>
          <b>
            {bankData.length}
            <span> 位</span>
          </b>
          <p>{BANKS[bank].name}</p>
        </div>
        <div>
          <b>
            {Math.max(1, Math.ceil((count * 4) / 60))}–
            {Math.max(2, Math.ceil((count * 7) / 60))}
            <span> 分钟</span>
          </b>
          <p>当前模式预计用时</p>
        </div>
      </section>
      <section id="modes" className="mode-section">
        <div className="section-heading">
          <div>
            <h2>按标签选人，再选题量</h2>
          </div>
        </div>
        <div className="bank-selector" role="group" aria-label="标签范围">
          {(Object.keys(BANKS) as Bank[]).map((key) => (
            <button
              key={key}
              aria-pressed={bank === key}
              className={bank === key ? "bank-selected" : ""}
              onClick={() => {
                setBank(key);
                setGender("all");
                setEra("all");
                setCustomCount("");
              }}
            >
              <span>
                <b>{BANKS[key].name}</b>
                <strong>{filterBank(data, key).length} 位</strong>
              </span>
              <p>{BANKS[key].description}</p>
            </button>
          ))}
        </div>
        <div className="gender-scope">
          <span id="gender-scope-label">测试范围</span>
          <div
            className="gender-options"
            role="group"
            aria-labelledby="gender-scope-label"
          >
            {[
              { value: "all", label: "不限性别", count: bankData.length },
              { value: "男性", label: "仅男性声优", count: men },
              { value: "女性", label: "仅女性声优", count: women },
            ].map((option) => (
              <button
                key={option.value}
                aria-pressed={gender === option.value}
                onClick={() => {
                  setGender(option.value);
                  setCustomCount("");
                }}
              >
                {option.label} <small>{option.count} 位</small>
              </button>
            ))}
          </div>
        </div>
        <div className="mode-grid">
          {(Object.keys(MODES) as Mode[]).map((key, i) => {
            const m = MODES[key],
              Icon = [Zap, Layers3, Orbit][i];
            return (
              <button
                className={`mode-card ${mode === key ? "selected" : ""}`}
                onClick={() => setMode(key)}
                key={key}
              >
                <div className="mode-top">
                  <span className="mode-icon">
                    <Icon size={23} strokeWidth={1.6} />
                  </span>
                  {key === "quick" ? (
                    <span className="badge">轻松入门</span>
                  ) : key === "standard" ? (
                    <span className="badge neutral">推荐体验</span>
                  ) : (
                    <span className="mode-number">0{i + 1}</span>
                  )}
                </div>
                <h3>{m.name}</h3>
                <div className="mode-bottom">
                  <span>
                    <b>{Math.min(m.count, available)}</b> 位声优{" "}
                  </span>
                  <span className="select-indicator">
                    {mode === key && <Check size={13} />}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
        <div className="question-count">
          <label htmlFor="question-count">自选答题数</label>
          <input
            id="question-count"
            type="number"
            min={1}
            max={available}
            step={1}
            value={customCount}
            placeholder={`默认 ${Math.min(MODES[mode].count, available)}`}
            aria-invalid={!countValid}
            onChange={(e) => setCustomCount(e.target.value)}
          />
          <button
            className="text-button"
            onClick={() => setCustomCount(String(available))}
            disabled={!available}
          >
            全部 {available} 位
          </button>
          {!countValid && (
            <span role="alert">请输入 1～{available} 的整数</span>
          )}
        </div>
        <div className="mode-settings">
          <button
            className="text-button"
            onClick={() => setAdvanced(!advanced)}
          >
            按出道年代筛选{" "}
            <ChevronDown size={15} className={advanced ? "rotated" : ""} />
          </button>
        </div>
        {advanced && (
          <div className="filter-panel">
            <label>
              出道年代{" "}
              <select
                value={era}
                onChange={(e) => {
                  setEra(e.target.value);
                  setCustomCount("");
                }}
              >
                <option value="all">全部年代</option>
                {eras.map((e) => (
                  <option key={e} value={e}>
                    {e}年代
                  </option>
                ))}
              </select>
            </label>
            {!eras.length && <small>当前样本尚未收录已核实的出道年份。</small>}
          </div>
        )}
        <div className="start-row">
          <div>
            <span className="tiny-dot" /> 已选择{" "}
            <strong>
              {BANKS[bank].name} · {MODES[mode].name} ·{" "}
              {gender === "all" ? "全部声优" : `${gender}声优`}
            </strong>
            <span className="start-count">共 {count} 位声优</span>
          </div>
          <button
            className="button primary"
            disabled={!count}
            onClick={() =>
              onStart(
                mode,
                gender,
                era,
                customCount === "" ? undefined : Number(customCount),
                bank,
              )
            }
          >
            开始填写 <ArrowRight size={17} />
          </button>
        </div>
        {current && !current.completedAt && (
          <div className="resume-banner">
            <div>
              <b>未完成的填写</b>
              <p>
                上次已记录 {Object.keys(current.answers).length} /{" "}
                {current.people.length} 位声优，进度已保存。
              </p>
            </div>
            <button className="text-button" onClick={onResume}>
              {current.ratingScale === "preference-v1"
                ? "继续填写"
                : "查看旧版记录"}{" "}
              <ArrowRight size={16} />
            </button>
          </div>
        )}
      </section>
      <section className="discovery">
        <div className="discovery-title">
          <h2>我的填写记录</h2>
          <button className="text-button" onClick={onHistory}>
            查看我的历史喜好表 <ArrowUpRight size={15} />
          </button>
        </div>
        <div className="discovery-item">
          <span>01</span>
          <h3>选择你的 GOAT</h3>
        </div>
        <div className="discovery-item">
          <span>02</span>
          <h3>记录真实喜好</h3>
        </div>
        <div className="discovery-item">
          <span>03</span>
          <h3>导出完整表格</h3>
        </div>
      </section>
    </>
  );
}
