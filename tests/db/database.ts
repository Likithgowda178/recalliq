import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";

import * as schema from "@/lib/db/schema";
import type { Database } from "@/lib/db/types";
import { problemSchema } from "@/features/problems/schema";
import { listTopics } from "@/features/problems/service";

/** An empty in-memory Postgres with the real migrations applied. */
export async function createTestDatabase() {
  const client = new PGlite();
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: "drizzle" });
  return { db: db as Database, close: () => client.close() };
}

let created = 0;

export async function createUser(db: Database) {
  created += 1;
  const id = `user-${created}`;
  await db
    .insert(schema.user)
    .values({ id, name: `User ${created}`, email: `${id}@example.test` });
  return id;
}

export async function topicIdsBySlug(db: Database) {
  const rows = await listTopics(db);
  return Object.fromEntries(rows.map(({ slug, id }) => [slug, id]));
}

/** Form values that pass validation, with the given fields replaced. */
export function problemInput(
  topicId: string,
  values: Partial<Parameters<typeof problemSchema.parse>[0] & object> = {},
) {
  return problemSchema.parse({
    title: "My problem",
    url: "",
    platform: "other",
    difficulty: "easy",
    topicIds: [topicId],
    status: "not_started",
    solvedOn: "",
    reviseOn: "",
    patternId: "",
    timeComplexity: "",
    spaceComplexity: "",
    remarks: "",
    ...values,
  });
}
