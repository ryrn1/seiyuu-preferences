import { useState } from "react";
import type { Seiyuu } from "../types";
import {
  BANKS,
  CATALOG_TAGS,
  filterBank,
  personTags,
  type Bank,
} from "../config/banks";
import { filterCatalog, topicCredits } from "../utils/catalog";

const PAGE_SIZE = 30;
export default function Catalog({
  data,
  onChoose,
}: {
  data: Seiyuu[];
  onChoose: (tag: Bank) => void;
}) {
  const [tag, setTag] = useState<Bank>("all");
  const [gender, setGender] = useState("all");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const rows = filterCatalog(data, tag, gender, query);
  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);
  const chooseTag = (value: Bank) => {
    setTag(value);
    setPage(0);
  };
  return (
    <section className="catalog-page">
      <div className="catalog-heading">
        <div>
          <div className="kicker">题库总表</div>
          <h1>声优图鉴</h1>
          <p>点击声优姓名查看来源资料。</p>
        </div>
        <button className="button primary" onClick={() => onChoose(tag)}>
          用{tag === "all" ? "全部声优" : "此标签"}填写
        </button>
      </div>
      <div className="catalog-tags" role="group" aria-label="按标签筛选总表">
        {(["all", ...CATALOG_TAGS] as Bank[]).map((key) => (
          <button
            key={key}
            aria-pressed={tag === key}
            onClick={() => chooseTag(key)}
          >
            {key === "all" ? "全部" : BANKS[key].name}
            <span>{filterBank(data, key).length}</span>
          </button>
        ))}
      </div>
      <div className="catalog-controls">
        <input
          aria-label="搜索声优、作品或角色"
          placeholder="搜索声优、作品或角色"
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(0);
          }}
        />
        <select
          aria-label="按性别筛选总表"
          value={gender}
          onChange={(e) => {
            setGender(e.target.value);
            setPage(0);
          }}
        >
          <option value="all">不限性别</option>
          <option value="女性">女性</option>
          <option value="男性">男性</option>
        </select>
        <span role="status">
          {rows.length} / {data.length} 位
        </span>
      </div>
      <div className="catalog-table-wrap">
        <table className="catalog-table">
          <thead>
            <tr>
              <th scope="col">声优</th>
              <th scope="col">标签</th>
              <th scope="col">作品／角色参考</th>
            </tr>
          </thead>
          <tbody>
            {rows
              .slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE)
              .map((p) => {
                const references = topicCredits(p.id);
                const source = p.sources?.find((url) =>
                  /^https?:\/\//i.test(url),
                );
                return (
                  <tr key={p.id}>
                    <th scope="row">
                      <b>
                        {source ? (
                          <a
                            className="catalog-name-link"
                            href={source}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={`${p.name_ja}的来源资料（新标签页打开）`}
                          >
                            {p.name_ja}
                          </a>
                        ) : (
                          p.name_ja
                        )}
                      </b>
                      <span className="catalog-gender">{p.gender}</span>
                    </th>
                    <td>
                      <div className="catalog-row-tags">
                        {personTags(p).map((key) => (
                          <button
                            key={key}
                            onClick={() => chooseTag(key)}
                            aria-label={`筛选${BANKS[key].name}`}
                          >
                            {BANKS[key].name}
                          </button>
                        ))}
                      </div>
                    </td>
                    <td>
                      {references.length
                        ? references.map((credit, i) => (
                            <div key={`${credit.group}-${i}`}>
                              <a
                                href={credit.source}
                                target="_blank"
                                rel="noreferrer"
                              >
                                {credit.group} · {credit.role}
                              </a>
                            </div>
                          ))
                        : (p.representative_works ?? []).map((work, i) => (
                            <div key={`${work}-${i}`}>
                              {work}
                              {p.representative_roles?.[i] &&
                                ` · ${p.representative_roles[i]}`}
                            </div>
                          ))}
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
        {!rows.length && <p className="catalog-empty">没有找到匹配的声优。</p>}
      </div>
      <div className="catalog-pagination">
        <button
          className="button"
          disabled={!currentPage}
          onClick={() => setPage(currentPage - 1)}
        >
          上一页
        </button>
        <span>
          {currentPage + 1} / {pageCount}
        </span>
        <button
          className="button"
          disabled={currentPage + 1 >= pageCount}
          onClick={() => setPage(currentPage + 1)}
        >
          下一页
        </button>
      </div>
    </section>
  );
}
