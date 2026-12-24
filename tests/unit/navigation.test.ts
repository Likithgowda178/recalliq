import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import {
  getNavigationTrail,
  mainNavigation,
  settingsItem,
} from "@/config/navigation";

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
});
