export interface Credit {
  work: string;
  role: string;
  source: string;
}
export interface Seiyuu {
  id: string;
  name_ja: string;
  name_zh?: string;
  name_romaji?: string;
  gender?: string;
  birth_year?: number | null;
  debut_year?: number | null;
  agency?: string;
  generation?: string;
  popularity_tier?: number | null;
  fields?: string[];
  credits?: Credit[];
  // Older JSON backups stored parallel arrays and nested credits.
  representative_roles?: string[];
  representative_works?: string[];
  image?: string | null;
  tags?: string[];
  catalog_tags?: string[];
  sources?: string[];
  curation?: {
    policy: string;
    checked_at: string;
    priority: number;
    credits?: Credit[];
  };
}
export type Mode = "quick" | "standard" | "full";
export interface Session {
  ratingScale?: "preference-v1";
  id: string;
  version: string;
  mode: Mode;
  requestedCount?: number;
  scope: {
    gender: string;
    era: string;
    bank?: "core" | "extended" | "imas" | "bangdream" | "lovelive" | "all";
  };
  people: Seiyuu[];
  answers: Record<string, number | string | null>;
  index: number;
  startedAt: string;
  completedAt?: string;
}
