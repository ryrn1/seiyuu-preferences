import rows from "./seiyuu.json";
import type { Seiyuu } from "../types";

// The live catalog has a fixed shape. Imported snapshots may predate it.
export type CatalogPerson = Seiyuu &
  Required<
    Pick<
      Seiyuu,
      | "name_romaji"
      | "gender"
      | "agency"
      | "fields"
      | "tags"
      | "catalog_tags"
      | "sources"
      | "credits"
    >
  >;
const people: CatalogPerson[] = rows;
export default people;
