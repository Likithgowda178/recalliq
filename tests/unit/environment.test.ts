import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { getAppAddress } from "@/config/address";
import { checkEnvironment } from "@/config/environment";

import { withVerifiedTls } from "@/lib/db/connection";

import nextConfig from "../../next.config";

const production = {
  DATABASE_URL:
    "postgresql://u:p@ep-x-pooler.eu.aws.neon.tech/db?sslmode=require",
  BETTER_AUTH_SECRET: "s".repeat(44),
  BETTER_AUTH_URL: "https://recalliq.example",
  NEXT_PUBLIC_APP_URL: "https://recalliq.example",
  OPENAI_API_KEY: "test-key-value",
  OPENAI_MODEL: "test-model",
};
const errorsFor = (changes: Record<string, string>) =>
  checkEnvironment({ ...production, ...changes }, true).errors;

describe("settings", () => {
  it("accepts complete production settings, with or without OpenAI", () => {
    expect(checkEnvironment(production, true)).toEqual({
      errors: [],
      warnings: [],
    });
    expect(errorsFor({ OPENAI_API_KEY: "", OPENAI_MODEL: "" })).toEqual([]);
  });

  it.each([
    ["DATABASE_URL", ""],
    ["DATABASE_URL", "postgresql://u:p@localhost/db"],
    ["DATABASE_URL", "postgresql://u:p@ep-x-pooler.neon.tech/db"],
    ["BETTER_AUTH_SECRET", "tiny-value"],
    ["BETTER_AUTH_URL", "http://recalliq.example"],
    ["NEXT_PUBLIC_APP_URL", ""],
    ["OPENAI_MODEL", ""],
    ["NEXT_PUBLIC_OPENAI_API_KEY", "anything"],
    ["NEXT_PUBLIC_NOTE", "test-key-value"],
  ])("refuses %s = %j and never repeats a value", (name, value) => {
    const errors = errorsFor({ [name]: value });
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain(name.includes("MODEL") ? "OPENAI" : name);
    if (value) expect(errors[0]).not.toContain(value);
  });

  it("has every variable in .env.example, without secrets", () => {
    const example = readFileSync(".env.example", "utf8");
    for (const name of Object.keys(production)) {
      expect(example).toMatch(new RegExp(`^${name}=`, "m"));
    }
    expect(example).not.toMatch(/^(DATABASE_URL|\w*SECRET|\w*KEY)=.+/m);
  });
});

it("takes the address from Vercel unless one is set", () => {
  const vercel = { VERCEL_PROJECT_PRODUCTION_URL: "recalliq.vercel.app" };
  expect(getAppAddress(vercel)).toBe("https://recalliq.vercel.app");
  expect(getAppAddress({ ...vercel, BETTER_AUTH_URL: "https://a.b" })).toBe(
    "https://a.b",
  );
  expect(getAppAddress({})).toBeUndefined();
  const address = { BETTER_AUTH_URL: "", NEXT_PUBLIC_APP_URL: "" };
  expect(errorsFor(address)).toEqual([]);
  expect(checkEnvironment({ ...production, ...address }, false).errors).toEqual(
    ["Set BETTER_AUTH_URL or NEXT_PUBLIC_APP_URL."],
  );
});

it("asks the database driver to check certificates", () => {
  const address = "postgresql://u:p@host/db?channel_binding=require&sslmode=";
  expect(withVerifiedTls(`${address}require`)).toBe(`${address}verify-full`);
  expect(withVerifiedTls(`${address}verify-full&a=b`)).toBe(
    `${address}verify-full&a=b`,
  );
  expect(withVerifiedTls("postgresql://localhost/db")).toBe(
    "postgresql://localhost/db",
  );
});

describe("security headers", () => {
  it("are set on every page", async () => {
    const [rule] = await nextConfig.headers!();
    const headers = Object.fromEntries(
      rule.headers.map(({ key, value }) => [key, value]),
    );
    expect(rule.source).toBe("/:path*");
    expect(headers["Content-Security-Policy"]).toContain(
      "frame-ancestors 'none'",
    );
    expect(headers["Content-Security-Policy"]).toContain("connect-src 'self'");
    expect(headers["Content-Security-Policy"]).not.toContain("unsafe-eval");
    expect(headers["X-Content-Type-Options"]).toBe("nosniff");
    expect(headers["Strict-Transport-Security"]).toBeDefined();
  });
});
