import type { Seiyuu } from "../types";
import { SAMPLING_POLICY } from "../config/sampling";

export default function CurationPolicy({ data }: { data: Seiyuu[] }) {
  const women = data.filter((p) => p.gender === "女性" && p.curation);
  const pending = data.filter(
    (p) => p.gender === "女性" && p.tags?.includes("待核验"),
  ).length;
  if (!women.length) return null;
  const agencies = new Map<string, number>();
  women.forEach((p) => {
    if (p.agency && p.agency !== "フリー")
      agencies.set(p.agency, (agencies.get(p.agency) || 0) + 1);
  });
  return (
    <details className="curation-policy">
      <summary>
        题库如何选人？
        <span>
          {women.length} 位已核验{pending > 0 ? ` · ${pending} 位快速扩展` : ""}
        </span>
      </summary>
      <p>
        已核验样本按实际出演履历精选：每位至少收录{" "}
        {SAMPLING_POLICY.minimumDistinctWorks}{" "}
        部不同作品的具名角色及来源，不以事务所名录顺序补足人数。兼顾经典作品、当代动画和企划作品；这是编辑选样，不是行业随机样本或客观人气排名。
      </p>
      <p>
        已核验女性样本中单一事务所最多 {SAMPLING_POLICY.maximumWomenPerAgency}{" "}
        位。快速测评优先「核心精选」，单一事务所原则上不超过{" "}
        {SAMPLING_POLICY.quickMaximumAgencyShare * 100}%（50 题时最多 10
        位）；自定义范围过窄、无法满足上限时才回填。标准测评增加事务所分层，全面测评遍历所选范围。
      </p>
      {pending > 0 && (
        <p>
          另有 {pending}{" "}
          位按姓名快速扩展的女声优，未逐人核验履历；事务所与年份等资料暂留空。
        </p>
      )}
      <div className="agency-tags">
        {[...agencies]
          .sort((a, b) => b[1] - a[1])
          .map(([name, count]) => (
            <span key={name}>
              {name}
              <b>{count}</b>
            </span>
          ))}
      </div>
      <p className="fine-print">
        所属按本次官方履历或职业名鉴记录，业务合作关系单独标注；未核实者留空，个人活动不虚构事务所。男性题库仍为原有样本。旧进度保留原题库快照，重新开始测评后使用新题库。
      </p>
    </details>
  );
}
