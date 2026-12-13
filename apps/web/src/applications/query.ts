/**
 * Reads and writes the signed-in applicant's tracker rows.
 *
 * Every statement carries `user_id` in its `where` clause, so an id from
 * another account behaves exactly like an id that does not exist. A write
 * resolves the scholarship by slug once and only joins what the wire contract
 * needs; the row is parsed by `applicationSchema` on the way out, so a column
 * that drifts from the contract fails here instead of reaching a render.
 */
import { and, asc, desc, eq, isNull, sql } from "drizzle-orm";

import { applications, scholarships } from "@bursary/db";
import {
  applicationSchema,
  saveApplicationInputSchema,
  type Application,
  type ApplicationStage,
  type SaveApplicationInput,
} from "@bursary/schema";

import type { ServerDatabase } from "../db/server";

/** The columns the tracker contract names, in database casing. */
const rowSelection = {
  id: applications.id,
  scholarshipId: applications.scholarship_id,
  scholarshipSlug: scholarships.slug,
  scholarshipTitle: scholarships.title,
  stage: applications.stage,
  priority: applications.priority,
  deadline: applications.deadline,
  createdAt: applications.created_at,
  updatedAt: applications.updated_at,
};

interface SelectedRow {
  readonly id: string;
  readonly scholarshipId: string;
  readonly scholarshipSlug: string;
  readonly scholarshipTitle: string;
  readonly stage: ApplicationStage;
  readonly priority: number;
  readonly deadline: string | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

function toApplication(row: SelectedRow): Application {
  return applicationSchema.parse({
    ...row,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  });
}

/** Every row the user owns, newest change first, with its award's name. */
export async function loadApplications(db: ServerDatabase, userId: string): Promise<Application[]> {
  const rows = await db
    .select(rowSelection)
    .from(applications)
    .innerJoin(scholarships, eq(scholarships.id, applications.scholarship_id))
    .where(eq(applications.user_id, userId))
    .orderBy(desc(applications.updated_at), asc(applications.id));

  return rows.map(toApplication);
}

/** The user's row for one award, or null when they have not saved it. */
export async function loadApplicationFor(
  db: ServerDatabase,
  userId: string,
  slug: string,
): Promise<Application | null> {
  const rows = await db
    .select(rowSelection)
    .from(applications)
    .innerJoin(scholarships, eq(scholarships.id, applications.scholarship_id))
    .where(and(eq(applications.user_id, userId), eq(scholarships.slug, slug)))
    .limit(1);

  const row = rows[0];
  return row ? toApplication(row) : null;
}

async function loadApplicationById(
  db: ServerDatabase,
  userId: string,
  id: string,
): Promise<Application | null> {
  const rows = await db
    .select(rowSelection)
    .from(applications)
    .innerJoin(scholarships, eq(scholarships.id, applications.scholarship_id))
    .where(and(eq(applications.user_id, userId), eq(applications.id, id)))
    .limit(1);

  const row = rows[0];
  return row ? toApplication(row) : null;
}

export interface SaveApplicationResult {
  readonly application: Application;
  readonly created: boolean;
}

/**
 * Saves an award in its first stage, or returns the row that already exists.
 *
 * The provider's stated deadline is copied once, at save time; a later stage
 * move leaves it untouched (D020). `null` means no live award carries the slug.
 */
export async function saveApplication(
  db: ServerDatabase,
  userId: string,
  input: SaveApplicationInput,
): Promise<SaveApplicationResult | null> {
  const parsed = saveApplicationInputSchema.parse(input);

  const existing = await loadApplicationFor(db, userId, parsed.scholarshipSlug);
  if (existing) return { application: existing, created: false };

  const targets = await db
    .select({ id: scholarships.id, deadline: scholarships.next_deadline })
    .from(scholarships)
    .where(and(eq(scholarships.slug, parsed.scholarshipSlug), isNull(scholarships.deleted_at)))
    .limit(1);

  const target = targets[0];
  if (!target) return null;

  const inserted = await db
    .insert(applications)
    .values({
      user_id: userId,
      scholarship_id: target.id,
      stage: parsed.stage,
      deadline: target.deadline,
    })
    .onConflictDoNothing({ target: [applications.user_id, applications.scholarship_id] })
    .returning({ id: applications.id });

  const application = await loadApplicationFor(db, userId, parsed.scholarshipSlug);
  if (!application) throw new Error("application insert returned no row");
  return { application, created: inserted.length > 0 };
}

/** Moves one owned row to a new stage. `null` means it is absent or not owned. */
export async function updateApplicationStage(
  db: ServerDatabase,
  userId: string,
  id: string,
  stage: ApplicationStage,
): Promise<Application | null> {
  const rows = await db
    .update(applications)
    .set({ stage, updated_at: sql`now()` })
    .where(and(eq(applications.id, id), eq(applications.user_id, userId)))
    .returning({ id: applications.id });

  if (rows.length === 0) return null;
  return loadApplicationById(db, userId, id);
}

/** Removes one owned row. `false` means it is absent or not owned. */
export async function removeApplication(
  db: ServerDatabase,
  userId: string,
  id: string,
): Promise<boolean> {
  const rows = await db
    .delete(applications)
    .where(and(eq(applications.id, id), eq(applications.user_id, userId)))
    .returning({ id: applications.id });

  return rows.length > 0;
}
