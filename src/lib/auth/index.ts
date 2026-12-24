import "server-only";

import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";

import { getAppAddress } from "@/config/address";
import { registrationSchema } from "@/features/auth/schema";
import { getDb } from "@/lib/db";
import {
  account,
  rateLimit,
  session,
  user,
  verification,
} from "@/lib/db/schema";

function createAuth() {
  // Better Auth would fall back to a publicly known secret in development.
  if (!process.env.BETTER_AUTH_SECRET) {
    throw new Error(
      "BETTER_AUTH_SECRET is not set. Add it to .env.local as described in docs/DEVELOPMENT_GUIDE.md.",
    );
  }

  return betterAuth({
    appName: "RecallIQ",
    baseURL: getAppAddress(process.env),
    secret: process.env.BETTER_AUTH_SECRET,
    telemetry: { enabled: false },
    database: drizzleAdapter(getDb(), {
      provider: "pg",
      schema: { user, session, account, verification, rateLimit },
      transaction: true,
    }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
    },
    session: {
      expiresIn: 60 * 60 * 24 * 7,
      updateAge: 60 * 60 * 24,
    },
    user: { deleteUser: { enabled: true } },
    // Counters are kept in the database so that every server shares them.
    rateLimit: { storage: "database" },
    // Names and pictures are changed by our own action, which validates them.
    disabledPaths: ["/update-user"],
    databaseHooks: {
      user: {
        create: {
          before: async (data) => {
            const parsed = registrationSchema.shape.name.safeParse(data.name);
            if (!parsed.success) {
              throw new APIError("BAD_REQUEST", {
                message: parsed.error.issues[0]?.message,
              });
            }
            return { data: { ...data, name: parsed.data, image: null } };
          },
        },
      },
    },
    // Must stay last, so that it sees cookies set by other plugins.
    plugins: [nextCookies()],
  });
}

let instance: ReturnType<typeof createAuth> | undefined;

/** Created on first use, because the build has no database or secret. */
export function getAuth() {
  instance ??= createAuth();
  return instance;
}
