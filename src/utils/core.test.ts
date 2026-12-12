import { describe, it, expect } from "vitest";
import { sample } from "./sampling";
import { validateSession } from "./storage";
import type { Session, Seiyuu } from "../types";
import raw from "../data/seiyuu.json";
import collections from "../data/collections.json";
import { SAMPLING_POLICY } from "../config/sampling";
const people: Seiyuu[] = raw;
describe("正式题库完整性", () => {
  it("总表统一使用成对的作品和角色，支持新旧记录导入", () => {
    for (const p of raw) {
      expect(
        p.credits.every(
          (c) =>
            c.work && c.role && (!c.source || c.source.startsWith("https://")),
        ),
      ).toBe(true);
      expect(
        [p.sources, p.fields, p.tags, p.catalog_tags].every(Array.isArray),
      ).toBe(true);
    }
    const person = people.find((p) => p.curation)!;
    const { credits, ...base } = person;
    const legacy = {
      ...base,
      curation: { ...person.curation, credits },
      representative_works: credits!.map((c) => c.work),
      representative_roles: credits!.map((c) => c.role),
    };
    expect(validateSession({ ...session(), people: [legacy] })).toBe(true);
    expect(
      validateSession({
        ...session(),
        people: [{ ...person, credits: [{ work: "缺角色" }] }],
      }),
    ).toBe(false);
  });
  it("第五组只追加73位缺失成员，原412条记录仍保留", () => {
    const batch = collections.find((c) => c.id === "women-banglove-05")!;
    expect(batch.ids).toHaveLength(73);
    const records = people.filter((p) => batch.ids.includes(p.id));
    expect(records).toHaveLength(73);
    expect(
      records.every(
        (p) =>
          p.tags?.includes("专题新增") &&
          p.tags.includes("待核验") &&
          !p.curation,
      ),
    ).toBe(true);
    expect(people.filter((p) => !batch.ids.includes(p.id))).toHaveLength(412);
  });
  it("包含473位女性，所有姓名与ID唯一，核验记录保留原来源", () => {
    expect(people.filter((p) => p.gender === "女性")).toHaveLength(473);
    expect(people.filter((p) => p.gender === "男性")).toHaveLength(12);
    expect(new Set(people.map((p) => p.id)).size).toBe(people.length);
    expect(
      new Set(people.map((p) => p.name_ja.normalize("NFKC").replace(/\s/g, "")))
        .size,
    ).toBe(people.length);
    expect(
      people.every(
        (p) =>
          p.tags?.includes("待核验") ||
          (p.sources?.length &&
            p.sources.every((source) => {
              const url = new URL(source);
              return url.protocol === "https:";
            })),
      ),
    ).toBe(true);
  });
  it("第二组收录100位不同女性，并能在完整题库中找到全部记录", () => {
    const batch = collections.find((c) => c.id === "women-career-02")!;
    expect(batch.ids).toHaveLength(100);
    expect(new Set(batch.ids).size).toBe(100);
    const records = people.filter((p) => batch.ids.includes(p.id));
    expect(records).toHaveLength(100);
    expect(records.every((p) => p.gender === "女性")).toBe(true);
    expect(
      people.filter(
        (p) => !batch.ids.includes(p.id) && !p.tags?.includes("待核验"),
      ),
    ).toHaveLength(112);
  });
  it("第三组新增100位待核验女性，不伪造事务所与履历来源", () => {
    const batch = collections.find((c) => c.id === "women-expanded-03")!;
    expect(batch.ids).toHaveLength(100);
    const records = people.filter((p) => batch.ids.includes(p.id));
    expect(records).toHaveLength(100);
    expect(people.filter((p) => p.tags?.includes("待核验"))).toHaveLength(273);
    expect(
      records.every(
        (p) =>
          p.gender === "女性" &&
          p.tags?.includes("待核验") &&
          !p.agency &&
          !p.curation &&
          !p.sources?.length,
      ),
    ).toBe(true);
    expect(people.filter((p) => !batch.ids.includes(p.id))).toHaveLength(385);
  });
  it("第四组为100位不重复的偶像大师相关女性，系列与角色参考齐全", () => {
    const batch = collections.find((c) => c.id === "women-imas-04")!;
    expect(batch.ids).toHaveLength(100);
    expect(new Set(batch.ids).size).toBe(100);
    const records = people.filter((p) => batch.ids.includes(p.id));
    expect(records).toHaveLength(100);
    expect(
      records.every(
        (p) =>
          p.gender === "女性" &&
          p.tags?.includes("アイドルマスター") &&
          p.tags.includes("待核验") &&
          !p.curation &&
          p.credits?.length === 1 &&
          !!p.credits[0].role,
      ),
    ).toBe(true);
    const series = [
      "シャイニーカラーズ",
      "ミリオンライブ！",
      "765プロ・961プロ",
      "シンデレラガールズ",
      "学園アイドルマスター",
    ];
    expect(
      series.map((s) => records.filter((p) => p.tags?.includes(s)).length),
    ).toEqual([25, 18, 4, 41, 12]);
    expect(people.filter((p) => !batch.ids.includes(p.id))).toHaveLength(385);
  });
  it("原200位已核验女性保留跨事务所履历，每位至少两部不同作品", () => {
    const women = people.filter(
      (p) => p.gender === "女性" && !p.tags?.includes("待核验"),
    );
    expect(women).toHaveLength(200);
    const agencies = new Map<string, number>();
    for (const person of women) {
      expect(person.curation?.policy).toBe(SAMPLING_POLICY.version);
      expect(
        new Set(person.credits?.map((c) => c.work)).size,
      ).toBeGreaterThanOrEqual(SAMPLING_POLICY.minimumDistinctWorks);
      expect(
        person.credits?.every(
          (c) => c.role.trim() && c.source.startsWith("https://"),
        ),
      ).toBe(true);

      if (person.agency)
        agencies.set(person.agency, (agencies.get(person.agency) || 0) + 1);
    }
    expect(agencies.size).toBeGreaterThanOrEqual(15);
    expect(Math.max(...agencies.values())).toBeLessThanOrEqual(
      SAMPLING_POLICY.maximumWomenPerAgency,
    );
  });
});
function session(answers: Session["answers"] = {}): Session {
  return {
    id: "test",
    version: "1",
    mode: "full",
    scope: { gender: "all", era: "all" },
    people,
    answers,
    index: 0,
    startedAt: "2026-12-07T12:00:00Z",
  };
}
describe("抽样与导入", () => {
  it("自选题量覆盖三种模式，限制范围且拒绝非法题数", () => {
    for (const mode of ["quick", "standard", "full"] as const) {
      expect(sample(people, mode, "女性", "all", 1)).toHaveLength(1);
      const selected = sample(people, mode, "女性", "all", 75);
      expect(selected).toHaveLength(75);
      expect(selected.every((p) => p.gender === "女性")).toBe(true);
      expect(new Set(selected.map((p) => p.id)).size).toBe(75);
      expect(sample(people, mode, "男性", "all", 100)).toHaveLength(12);
      for (const invalid of [0, -1, 1.5, NaN, Infinity])
        expect(sample(people, mode, "all", "all", invalid)).toEqual([]);
    }
  });
  const big = Array.from({ length: 6000 }, (_, i) => ({
    id: `p${i}`,
    name_ja: `测试声优${i}`,
    gender: i % 2 ? "男性" : "女性",
    debut_year: 1980 + (i % 45),
    popularity_tier: i % 3,
    fields: [i % 2 ? "游戏" : "动画"],
  }));
  it("三模式自动适配小题库、无重复", () => {
    for (const mode of ["quick", "standard", "full"] as const) {
      const result = sample(people, mode);
      const expected = Math.min(
        mode === "quick" ? 30 : mode === "standard" ? 60 : Infinity,
        people.length,
      );
      expect(result.length).toBe(expected);
      expect(new Set(result.map((p) => p.id)).size).toBe(expected);
    }
  });
  it("数千题库抽样数正确，过滤范围生效", () => {
    expect(sample(big, "quick")).toHaveLength(30);
    expect(sample(big, "standard")).toHaveLength(60);
    expect(sample(big, "full")).toHaveLength(6000);
    const filtered = sample(big, "standard", "女性", "2000");
    expect(
      filtered.every(
        (p) =>
          p.gender === "女性" && p.debut_year! >= 2000 && p.debut_year! <= 2009,
      ),
    ).toBe(true);
    expect(new Set(filtered.map((p) => p.id)).size).toBe(filtered.length);
  });
  it("三种测评模式均只抽取所选性别，并按实际人数调整题量", () => {
    for (const mode of ["quick", "standard", "full"] as const) {
      for (const gender of ["男性", "女性"]) {
        const selected = sample(people, mode, gender);
        const available = people.filter((p) => p.gender === gender).length;
        const expected = Math.min(
          mode === "quick" ? 30 : mode === "standard" ? 60 : Infinity,
          available,
        );
        expect(selected).toHaveLength(expected);
        expect(selected.every((p) => p.gender === gender)).toBe(true);
        expect(new Set(selected.map((p) => p.id)).size).toBe(expected);
      }
    }
  });
  it("分层涵盖性别与年代、处理重复 ID 与空范围", () => {
    const result = sample(big, "standard");
    expect(new Set(result.map((p) => p.gender)).size).toBe(2);
    expect(
      new Set(result.map((p) => Math.floor(p.debut_year! / 10))).size,
    ).toBe(5);
    expect(sample([...people, ...people], "full")).toHaveLength(people.length);
    expect(sample(people, "quick", "无匹配")).toEqual([]);
  });
  it("女性快速测评限制单一事务所占比，且保留完整题量", () => {
    for (let attempt = 0; attempt < 10; attempt++) {
      const selected = sample(people, "quick", "女性");
      const counts = new Map<string, number>();
      selected.forEach((p) => {
        if (p.agency) counts.set(p.agency, (counts.get(p.agency) || 0) + 1);
      });
      expect(selected).toHaveLength(30);
      expect(Math.max(...counts.values())).toBeLessThanOrEqual(6);
      expect(counts.size).toBeGreaterThanOrEqual(10);
    }
  });
  it("核心精选优先，但不越过可实现的事务所限额", () => {
    const curated: Seiyuu[] = Array.from({ length: 100 }, (_, i) => ({
      id: `curated-${i}`,
      name_ja: `测试${i}`,
      gender: "女性",
      agency: `agency-${Math.floor(i / 20)}`,
      curation: {
        policy: "test",
        checked_at: "2026-12-07",
        priority: i < 60 ? 1 : 2,
        credits: [],
      },
    }));
    const selected = sample(curated, "quick", "女性");
    expect(selected.filter((p) => p.curation?.priority === 1)).toHaveLength(18);
    expect(new Set(selected.map((p) => p.id)).size).toBe(30);
    for (const agency of new Set(curated.map((p) => p.agency)))
      expect(selected.filter((p) => p.agency === agency)).toHaveLength(6);
  });
  it("自定义范围只有一家事务所时允许回填，避免少题或死循环", () => {
    const narrow = people.slice(0, 8).map((p) => ({ ...p, agency: "single" }));
    expect(sample(narrow, "quick")).toHaveLength(8);
    expect(sample([], "quick")).toEqual([]);
  });
  it("备份往返保留题目顺序、作答与进度", () => {
    const s = { ...session({ matsuoka: 4, hayami: null }), index: 2 };
    const restored = JSON.parse(JSON.stringify(s));
    expect(validateSession(restored)).toBe(true);
    expect(restored).toEqual(s);
  });
  it("拒绝非法分数、重复 ID、越界进度与坏元数据", () => {
    expect(validateSession(session({ matsuoka: 6 }))).toBe(false);
    expect(validateSession(session({ matsuoka: 1.5 }))).toBe(false);
    expect(validateSession({ ...session(), index: people.length })).toBe(false);
    expect(
      validateSession({ ...session(), people: [people[0], people[0]] }),
    ).toBe(false);
    expect(validateSession({ ...session(), startedAt: "bad" })).toBe(false);
    expect(validateSession(session({ unknown: 3 }))).toBe(false);
  });
  it("字段缺失仍可导入", () => {
    const s = session({ x: 2 });
    s.people = [{ id: "x", name_ja: "测试数据" }];
    expect(validateSession(s)).toBe(true);
  });
});
