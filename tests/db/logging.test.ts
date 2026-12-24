import { eq, sql } from "drizzle-orm";
import { expect, it } from "vitest";

import { user } from "@/lib/db/schema";
import { hideValuesInErrors } from "@/lib/db/hide-values";
import { isUniqueViolation } from "@/lib/db/helpers";

import { createTestDatabase } from "./database";

it("keeps personal values out of database errors", async () => {
  hideValuesInErrors();
  hideValuesInErrors();
  const { db, close } = await createTestDatabase();
  const secret = "private@example.test";
  const add = () =>
    db.insert(user).values({ id: "1", name: "Private name", email: secret });
  await add();

  const failures = [
    await add().catch((error: unknown) => error),
    await db
      .select()
      .from(user)
      .where(eq(sql`missing_column`, secret))
      .catch((error: unknown) => error),
  ];
  for (const error of failures) {
    expect(error).toBeInstanceOf(Error);
    const { message, stack, cause } = error as Error;
    const logged = [message, stack, JSON.stringify(error)].join("\n");
    expect(logged).toContain("Failed query");
    expect(logged).not.toMatch(/private/i);
    expect(JSON.stringify(cause)).not.toMatch(/private@/);
    expect(String((cause as { detail?: string }).detail)).not.toMatch(
      /private@/,
    );
  }
  // Code that looks at the kind of error still works.
  expect(isUniqueViolation(failures[0])).toBe(true);
  await close();
});
