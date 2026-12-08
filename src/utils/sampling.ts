import type { Mode, Seiyuu } from "../types";
import { MODES } from "../config/scoring";
import { SAMPLING_POLICY } from "../config/sampling";

const shuffle = <T>(items: T[]) => {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

function decade(person: Seiyuu) {
  return person.debut_year
    ? String(Math.floor(person.debut_year / 10) * 10)
    : person.generation || "unknown";
}

function priority(person: Seiyuu) {
  if (person.curation) return person.curation.priority;
  return SAMPLING_POLICY.legacyCoreIds.some((id) => id === person.id) ? 1 : 2;
}

function quickSample(pool: Seiyuu[], target: number): Seiyuu[] {
  const remaining = shuffle(pool);
  const genderSizes = new Map<string, number>();
  for (const person of pool) {
    const gender = person.gender || "unknown";
    genderSizes.set(gender, (genderSizes.get(gender) || 0) + 1);
  }
  // Largest-remainder quotas preserve the selected pool's gender proportions.
  const quotas = [...genderSizes].map(([gender, size]) => ({
    gender,
    count: Math.floor((target * size) / pool.length),
    fraction: ((target * size) / pool.length) % 1,
  }));
  let extra = target - quotas.reduce((sum, item) => sum + item.count, 0);
  quotas.sort((a, b) => b.fraction - a.fraction);
  for (const quota of quotas) if (extra-- > 0) quota.count++;
  const genderQuotas = new Map(quotas.map((item) => [item.gender, item.count]));
  const genders = new Map<string, number>(),
    agencies = new Map<string, number>(),
    decades = new Map<string, number>(),
    fields = new Map<string, number>();
  const agencyLimit = Math.max(
    1,
    Math.ceil(target * SAMPLING_POLICY.quickMaximumAgencyShare),
  );
  const result: Seiyuu[] = [];
  while (result.length < target) {
    const inQuota = remaining.filter(
      (p) =>
        (genders.get(p.gender || "unknown") || 0) <
        (genderQuotas.get(p.gender || "unknown") || 0),
    );
    const withinAgencyLimit = inQuota.filter(
      (p) => !p.agency || (agencies.get(p.agency) || 0) < agencyLimit,
    );
    // A narrow custom scope may make the cap impossible; then fill the requested count.
    const eligible = withinAgencyLimit.length ? withinAgencyLimit : inQuota;
    const rank = (p: Seiyuu) => [
      priority(p),
      p.agency ? agencies.get(p.agency) || 0 : 0,
      decades.get(decade(p)) || 0,
      fields.get(p.fields?.[0] || "unknown") || 0,
    ];
    const person = eligible.reduce((best, candidate) => {
      const a = rank(candidate),
        b = rank(best);
      for (let i = 0; i < a.length; i++)
        if (a[i] !== b[i]) return a[i] < b[i] ? candidate : best;
      return best;
    });
    result.push(person);
    remaining.splice(remaining.indexOf(person), 1);
    const gender = person.gender || "unknown",
      era = decade(person),
      field = person.fields?.[0] || "unknown";
    genders.set(gender, (genders.get(gender) || 0) + 1);
    if (person.agency)
      agencies.set(person.agency, (agencies.get(person.agency) || 0) + 1);
    decades.set(era, (decades.get(era) || 0) + 1);
    fields.set(field, (fields.get(field) || 0) + 1);
  }
  return shuffle(result);
}

export function sample(
  data: Seiyuu[],
  mode: Mode,
  gender = "all",
  era = "all",
  requestedCount?: number,
) {
  if (
    requestedCount !== undefined &&
    (!Number.isInteger(requestedCount) || requestedCount < 1)
  )
    return [];
  const pool = [
    ...new Map(
      data
        .filter(
          (person) =>
            (gender === "all" || person.gender === gender) &&
            (era === "all" || decade(person) === era),
        )
        .map((person) => [person.id, person]),
    ).values(),
  ];
  const target = Math.min(requestedCount ?? MODES[mode].count, pool.length);
  if (mode === "full" && target === pool.length) return pool;
  if (!target) return [];
  if (mode === "quick") return quickSample(pool, target);
  const strata = new Map<string, Seiyuu[]>();
  for (const person of pool) {
    const key = [
      person.gender || "unknown",
      decade(person),
      person.popularity_tier ?? "unknown",
      person.fields?.[0] || "unknown",
      person.agency || "unknown",
    ].join("/");
    if (!strata.has(key)) strata.set(key, []);
    strata.get(key)!.push(person);
  }
  const buckets = shuffle([...strata.values()]).map(shuffle);
  const result: Seiyuu[] = [];
  while (result.length < target) {
    for (const bucket of buckets)
      if (bucket.length && result.length < target) result.push(bucket.pop()!);
  }
  return shuffle(result);
}
