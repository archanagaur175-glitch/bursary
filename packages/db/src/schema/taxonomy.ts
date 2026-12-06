/**
 * Reference taxonomy: countries, ISCED-F disciplines and ROR institutions.
 *
 * These tables are seeded from static files and change rarely. Scholarships
 * store ISO codes and codes, not free text, so filters stay stable.
 */
import { sql } from "drizzle-orm";
import {
  boolean,
  char,
  index,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const countries = pgTable("countries", {
  code: char("code", { length: 2 }).primaryKey(),
  alpha3: char("alpha3", { length: 3 }).notNull().unique(),
  name: text("name").notNull(),
  region: text("region"),
  subregion: text("subregion"),
  is_active: boolean("is_active").notNull().default(true),
});

export const disciplines = pgTable(
  "disciplines",
  {
    code: text("code").primaryKey(),
    name: text("name").notNull(),
    broad_code: text("broad_code").notNull(),
    broad_name: text("broad_name").notNull(),
  },
  (table) => [index("disciplines_broad_idx").on(table.broad_code)],
);

export const institutions = pgTable(
  "institutions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ror_id: text("ror_id").unique(),
    name: text("name").notNull(),
    country_code: char("country_code", { length: 2 }).references(() => countries.code, {
      onDelete: "set null",
    }),
    homepage_url: text("homepage_url"),
    created_at: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("institutions_name_trgm_idx").using("gin", sql`${table.name} gin_trgm_ops`),
    index("institutions_country_idx").on(table.country_code),
  ],
);
