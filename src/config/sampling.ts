/** Editorial curation rules, not an objective popularity ranking. */
export const SAMPLING_POLICY = {
  version: "career-credits-v1",
  minimumDistinctWorks: 2,
  maximumWomenPerAgency: 15,
  quickMaximumAgencyShare: 0.2,
  // These legacy entries predate the curated female database.
  legacyCoreIds: ["matsuoka", "shimono", "otsuka", "amasaki"],
} as const;
