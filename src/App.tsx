import { lazy, Suspense, useEffect, useState } from "react";
import { AudioLines, Moon, Sun, ArrowUpRight, X } from "lucide-react";
import rawData from "./data/seiyuu.json";
import type { Mode, Seiyuu, Session } from "./types";
import Home from "./pages/Home";
import Quiz from "./pages/Quiz";
import History from "./pages/History";
import { sample } from "./utils/sampling";
import { clear, read, validateSession, write } from "./utils/storage";
import { DATABASE_VERSION } from "./config/scoring";
import CurationPolicy from "./components/CurationPolicy";
import { filterBank, type Bank } from "./config/banks";
const Results = lazy(() => import("./pages/Results"));
const Catalog = lazy(() => import("./pages/Catalog"));
const data: Seiyuu[] = rawData;
const initialCurrent = read<Session | null>("current", null);
export default function App() {
  const [current, setCurrent] = useState<Session | null>(
    initialCurrent && validateSession(initialCurrent) ? initialCurrent : null,
  );
  const [history, setHistory] = useState<Session[]>(() => {
    const stored = read<unknown>("history", []);
    return Array.isArray(stored) ? stored.filter(validateSession) : [];
  });
  const [page, setPage] = useState<
    "home" | "quiz" | "results" | "history" | "catalog"
  >(
    initialCurrent &&
      validateSession(initialCurrent) &&
      !initialCurrent.completedAt &&
      initialCurrent.ratingScale === "preference-v1"
      ? "quiz"
      : "home",
  );
  const [selected, setSelected] = useState<Session | null>(null),
    [about, setAbout] = useState(false),
    [toast, setToast] = useState("");
  const [initialBank, setInitialBank] = useState<Bank>("core");
  const [theme, setTheme] = useState(() =>
    read<string>(
      "theme",
      matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light",
    ),
  );
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      write("theme", theme);
    } catch {
      setToast("无法保存主题设置，请检查浏览器存储权限");
    }
  }, [theme]);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [page]);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(""), 4500);
    return () => clearTimeout(id);
  }, [toast]);
  function save(s: Session) {
    setCurrent(s);
    try {
      write("current", s);
    } catch {
      setToast("本地保存失败，可能是存储空间已满。请及时导出记录。");
    }
  }
  function saveHistory(s: Session[]) {
    setHistory(s);
    try {
      write("history", s);
    } catch {
      setToast("历史保存失败，请导出记录备份");
    }
  }
  function start(
    mode: Mode,
    gender: string,
    era: string,
    count?: number,
    bank: Bank = "core",
  ) {
    if (
      current &&
      !current.completedAt &&
      Object.keys(current.answers).length &&
      !confirm(
        "开始新的喜好表会替换未完成进度。需要保存时，请先到历史记录导出。继续开始？",
      )
    )
      return;
    const people = sample(filterBank(data, bank), mode, gender, era, count);
    if (!people.length) {
      setToast("当前范围内没有可用声优");
      return;
    }
    const s: Session = {
      ratingScale: "preference-v1",
      id: crypto.randomUUID(),
      version: DATABASE_VERSION,
      mode,
      ...(count !== undefined ? { requestedCount: people.length } : {}),
      scope: { gender, era, bank },
      people,
      answers: {},
      index: 0,
      startedAt: new Date().toISOString(),
    };
    save(s);
    setPage("quiz");
  }
  function finish() {
    if (!current) return;
    const done = { ...current, completedAt: new Date().toISOString() };
    save(done);
    saveHistory([done, ...history.filter((s) => s.id !== done.id)]);
    setSelected(done);
    setPage("results");
  }
  return (
    <>
      <header className="site-header">
        <div className="header-inner">
          <button
            className="brand"
            onClick={() => setPage("home")}
            aria-label="声优喜好研究所首页"
          >
            <span className="brand-symbol">
              <AudioLines size={24} />
            </span>
            <span>声优喜好研究所</span>
          </button>
          <nav aria-label="主导航">
            <button
              className={page === "home" || page === "quiz" ? "nav-active" : ""}
              onClick={() => setPage("home")}
            >
              探索喜好表
            </button>
            <button
              className={page === "catalog" ? "nav-active" : ""}
              onClick={() => setPage("catalog")}
            >
              声优图鉴
            </button>
            <button
              className={page === "history" ? "nav-active" : ""}
              onClick={() => setPage("history")}
            >
              我的记录
            </button>
            <button onClick={() => setAbout(true)}>
              关于喜好表 <ArrowUpRight size={12} />
            </button>
          </nav>
          <button
            className="theme-toggle"
            aria-label={theme === "light" ? "切换深色模式" : "切换浅色模式"}
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
          >
            {theme === "light" ? <Moon size={17} /> : <Sun size={17} />}
          </button>
        </div>
      </header>
      <main className="main-container">
        {page === "home" && (
          <Home
            data={data}
            initialBank={initialBank}
            current={current}
            onStart={start}
            onResume={() => {
              if (current?.ratingScale === "preference-v1") setPage("quiz");
              else {
                setSelected(current);
                setPage("results");
              }
            }}
            onHistory={() => setPage("history")}
            onAbout={() => setAbout(true)}
          />
        )}
        {page === "catalog" && (
          <Suspense fallback={<div className="loading">正在打开声优图鉴…</div>}>
            <Catalog
              data={data}
              onChoose={(tag) => {
                setInitialBank(tag);
                setPage("home");
              }}
            />
          </Suspense>
        )}
        {page === "quiz" && current && (
          <Quiz
            session={current}
            onChange={save}
            onPause={() => setPage("home")}
            onFinish={finish}
          />
        )}
        {page === "results" && selected && (
          <Suspense fallback={<div className="loading">正在打开喜好表…</div>}>
            <Results
              session={selected}
              onHome={() => setPage("home")}
              onRetest={() => setPage("home")}
              notify={setToast}
            />
          </Suspense>
        )}
        {page === "history" && (
          <History
            sessions={history}
            current={current}
            onOpen={(s) => {
              setSelected(s);
              setPage("results");
            }}
            onDelete={(id) => saveHistory(history.filter((s) => s.id !== id))}
            onImport={(sessions) => {
              const completed = sessions.filter((s) => s.completedAt);
              saveHistory(
                [
                  ...new Map(
                    [...history, ...completed].map((s) => [s.id, s]),
                  ).values(),
                ].sort((a, b) =>
                  (b.completedAt || "").localeCompare(a.completedAt || ""),
                ),
              );
              const unfinished = sessions.find((s) => !s.completedAt);
              if (unfinished) save(unfinished);
            }}
            onClear={() => {
              try {
                clear();
                setCurrent(null);
                setHistory([]);
                setTheme("light");
                setToast("本地喜好表记录已清空");
              } catch {
                setToast("清除失败，请检查浏览器权限");
              }
            }}
            notify={setToast}
          />
        )}
      </main>
      <footer className="site-footer">
        <div>
          <span className="footer-brand">声优喜好研究所</span>
        </div>
        <span>记录声音与作品的偏爱</span>
        <button onClick={() => setAbout(true)}>关于喜好表</button>
      </footer>
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
      {about && (
        <div className="modal-backdrop" onClick={() => setAbout(false)}>
          <section
            className="modal about-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="about-title"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="modal-close icon-button"
              aria-label="关闭说明"
              onClick={() => setAbout(false)}
            >
              <X size={19} />
            </button>
            <div className="kicker">关于声优喜好研究所</div>
            <h2 id="about-title">从声音出发，认识你的热爱。</h2>
            <p>
              「声优喜好研究所」通过
              GOAT、喜欢、无感、配的什么东西、不熟五档，记录你对声优的个人偏好。
            </p>
            <h3>如何开始？</h3>
            <p>
              选择模式和范围，按真实感受为每位声优选择一档。数字键 1–5
              对应五个选项，支持方向键和列表模式。进度自动保存。「不熟」表示暂时无法评价，与负面评价分开记录。
            </p>
            <h3>关于当前题库</h3>
            <p>
              目前包含 {data.length}{" "}
              位声优。前两组女性样本按代表作品与具名角色精选；新增快速扩展名单尚未逐人核验。未核实的所属、年份和角色履历保持留空。
            </p>
            <CurationPolicy data={data} />
            <p>
              <a
                href="https://www.imenterprise.jp/profile_list_male.php"
                target="_blank"
                rel="noreferrer"
              >
                男性声优官方资料 ↗
              </a>
              　
              <a
                href="https://www.aoni.co.jp/actress/"
                target="_blank"
                rel="noreferrer"
              >
                女性声优官方资料示例 ↗
              </a>
            </p>
            <h3>数据与隐私</h3>
            <p>
              选择与记录保存在当前浏览器中，无需账号。
              {import.meta.env.VITE_ENABLE_AI !== "false" && (
                <>
                  主动点击 AI 吐槽时，会将已填写的声优、选项和自定义评价发送给
                  DeepSeek。
                </>
              )}
              清除浏览器数据可能导致记录丢失，请通过「我的记录」导出备份。JSON
              导入只接受有效答题记录。
            </p>
            <button className="button primary" onClick={() => setAbout(false)}>
              明白了，开始探索
            </button>
          </section>
        </div>
      )}
    </>
  );
}
