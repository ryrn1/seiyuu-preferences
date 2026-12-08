import { describe, expect, it } from "vitest";
import raw from "../data/seiyuu.json";
import type { Seiyuu, Session } from "../types";
import { BANKS, filterBank } from "../config/banks";
import { sample } from "./sampling";
import { validateSession } from "./storage";
import { scoreText } from "./export";
import { analysisPayload } from "./ai";
const people: Seiyuu[] = raw;
describe("内容题库与答题长度分离", () => {
  it("原三个子库保持412位，新专题复用记录，全库按ID去重", () => {
    const subsets = ["core", "extended", "imas"].map((bank) =>
      filterBank(people, bank as "core" | "extended" | "imas"),
    );
    expect(subsets.map((rows) => rows.length)).toEqual([160, 152, 100]);
    expect(new Set(subsets.flat().map((p) => p.id)).size).toBe(412);
    expect(
      subsets
        .flat()
        .map((p) => p.id)
        .sort(),
    ).toEqual(
      people
        .filter((p) => !p.tags?.includes("专题新增"))
        .map((p) => p.id)
        .sort(),
    );
    expect(filterBank(people, "all")).toHaveLength(485);
    const allSubsets = Object.keys(BANKS)
      .filter((key) => key !== "all")
      .map((key) => filterBank(people, key as keyof typeof BANKS));
    expect(new Set(allSubsets.flat().map((p) => p.id)).size).toBe(485);
    for (const subset of allSubsets)
      expect(new Set(subset.map((p) => p.id)).size).toBe(subset.length);
  });
  it("BanG Dream和Love Live各有独立专题，跨企划声优不重复入库", () => {
    const bang = filterBank(people, "bangdream");
    const love = filterBank(people, "lovelive");
    expect(bang).toHaveLength(52);
    expect(love).toHaveLength(71);
    for (const name of ["林鼓子", "進藤あまね", "櫻川めぐ"]) {
      const records = people.filter(
        (p) => p.name_ja.replace(/\s/g, "") === name,
      );
      expect(records).toHaveLength(1);
      expect(bang.some((p) => p.id === records[0].id)).toBe(true);
      expect(love.some((p) => p.id === records[0].id)).toBe(true);
    }
    expect(sample(bang, "quick")).toHaveLength(30);
    expect(sample(love, "standard")).toHaveLength(60);
    expect(
      filterBank(people, "core").some((p) => p.tags?.includes("专题新增")),
    ).toBe(false);
  });
  it("常规默认30位、标准60位，不混入第四组偶像大师专题", () => {
    const core = filterBank(people, "core");
    for (let i = 0; i < 5; i++) {
      const quick = sample(core, "quick");
      expect(quick).toHaveLength(30);
      expect(quick.every((p) => !p.tags?.includes("アイドルマスター"))).toBe(
        true,
      );
      expect(sample(core, "standard")).toHaveLength(60);
    }
    expect(sample(core, "full")).toHaveLength(160);
    expect(sample(filterBank(people, "imas"), "full")).toHaveLength(100);
    expect(sample(core, "standard", "女性", "all", 45)).toHaveLength(45);
  });
  it("题库范围随备份、TXT和AI保存，旧进度仍可导入", () => {
    const session: Session = {
      id: "bank",
      version: "1",
      ratingScale: "preference-v1",
      mode: "quick",
      scope: { gender: "all", era: "all", bank: "core" },
      people: sample(filterBank(people, "core"), "quick"),
      answers: {},
      index: 0,
      startedAt: "2026-12-08T00:00:00Z",
    };
    expect(validateSession(JSON.parse(JSON.stringify(session)))).toBe(true);
    expect(scoreText(session)).toContain(`题库范围：${BANKS.core.name}`);
    expect(analysisPayload(session)?.bank).toBe("core");
    expect(
      validateSession({
        ...session,
        scope: { ...session.scope, bank: "invalid" },
      }),
    ).toBe(false);
    delete session.scope.bank;
    expect(validateSession(session)).toBe(true);
  });
});
