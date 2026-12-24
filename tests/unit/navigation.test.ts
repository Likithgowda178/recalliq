import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";

import {
  getNavigationTrail,
  mainNavigation,
  settingsItem,
} from "@/config/navigation";
import { config, proxy } from "@/proxy";

const items = [...mainNavigation.flatMap((group) => group.items), settingsItem];

describe("navigation", () => {
  it("lists every requested section in order", () => {
    expect(items.map(({ title }) => title)).toEqual([
      "Dashboard",
      "Roadmaps",
      "Problems",
      "Daily Revision",
      "My Notes",
      "Analytics",
      "Intelligent Preparation",
      "Study Calendar",
      "AI Revision Studio",
      "Settings",
    ]);
  });

  it("only links to pages that exist", () => {
    const links = items.flatMap((item) => [item, ...(item.children ?? [])]);
    for (const { href } of links) {
      const file = path.join("src/app/(dashboard)", href, "page.tsx");
      expect(existsSync(file), file).toBe(true);
    }
  });

  it("builds the breadcrumb trail for nested pages", () => {
    const titles = getNavigationTrail("/preparation/mistake-journal").map(
      ({ title }) => title,
    );
    expect(titles).toEqual(["Intelligent Preparation", "Mistake Journal"]);
    expect(getNavigationTrail("/unknown")).toEqual([]);
  });

  it("covers the pages of single records", () => {
    const trail = (path: string) =>
      getNavigationTrail(path).map(({ title, href }) => [title, href]);
    expect(trail("/notes/new")).toEqual([
      ["My Notes", "/notes"],
      ["New", "/notes/new"],
    ]);
    expect(trail("/revision/recall")).toEqual([
      ["Daily Revision", "/revision"],
      ["Recall mode", "/revision/recall"],
    ]);
    expect(trail("/problems/import")[1]).toEqual([
      "Import",
      "/problems/import",
    ]);
    expect(trail("/preparation/mistake-journal/1/edit")).toEqual([
      ["Intelligent Preparation", "/preparation"],
      ["Mistake Journal", "/preparation/mistake-journal"],
      ["Details", "/preparation/mistake-journal/1"],
      ["Edit", "/preparation/mistake-journal/1/edit"],
    ]);
    expect(trail("/preparation/pattern-mastery/heap")).toHaveLength(3);
    expect(trail("/problems/1/edit")).toEqual([
      ["Problems", "/problems"],
      ["Details", "/problems/1"],
      ["Edit", "/problems/1/edit"],
    ]);
  });
});

describe("protected pages", () => {
  const folder = "src/app/(dashboard)";
  // The development gallery has no user data and answers 404 in production.
  const isPublic = (name: string) => name === "design-system";

  it("are all covered by the login redirect", () => {
    const sections = readdirSync(folder, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && !isPublic(entry.name))
      .map(({ name }) => `/${name}/:path*`);
    expect([...config.matcher].sort()).toEqual(sections.sort());
  });

  it("all check the session on the server", () => {
    const pages = readdirSync(folder, { recursive: true, encoding: "utf8" })
      .filter((file) => file.endsWith("page.tsx"))
      .filter((file) => !isPublic(file.split(path.sep)[0]));
    expect(pages.length).toBeGreaterThan(15);
    for (const page of pages) {
      const source = readFileSync(path.join(folder, page), "utf8");
      expect(source, page).toMatch(/await requireUser(Context)?\(\)/);
    }
  });

  it("send visitors to login and remember where they were going", () => {
    const response = proxy(
      new NextRequest("http://localhost:3000/problems?q=sum"),
    );
    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/login?next=%2Fproblems%3Fq%3Dsum",
    );
  });
});
