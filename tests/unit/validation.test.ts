import { describe, expect, it } from "vitest";

import { getSafeNextPath } from "@/features/auth/schema";
import { parseProblemListParams } from "@/features/problems/list-params";
import {
  detectPlatform,
  getTitleKey,
  getUrlKey,
} from "@/features/problems/problem-url";
import { problemSchema } from "@/features/problems/schema";
import { getStatusDates } from "@/features/problems/status";
import { roadmapSchema } from "@/features/roadmaps/schema";
import { profileSchema } from "@/features/settings/schema";

const ID = "7f1b0c1e-3a58-4c0a-9f0e-0d8c3f0a1b2c";

const problem = {
  title: " Two Sum ",
  url: "",
  platform: "leetcode",
  difficulty: "easy",
  topicIds: [ID],
  status: "not_started",
  solvedOn: "",
  reviseOn: "",
  patternId: "",
  timeComplexity: "",
  spaceComplexity: "",
  remarks: "",
};
const firstPath = (result: { error?: { issues: { path: PropertyKey[] }[] } }) =>
  result.error?.issues[0]?.path.join(".");

describe("problem links", () => {
  it("treats every address of one problem as the same", () => {
    const key = getUrlKey("https://leetcode.com/problems/two-sum/");
    expect(getUrlKey("http://www.leetcode.com/problems/Two-Sum")).toBe(key);
    expect(
      getUrlKey("https://leetcode.com/problems/two-sum/description/?tab=1"),
    ).toBe(key);
    expect(getUrlKey("https://leetcode.com/problems/3sum/")).not.toBe(key);
    expect(getUrlKey("https://codeforces.com/contest/4/problem/A")).toBe(
      getUrlKey("https://codeforces.com/problemset/problem/4/A"),
    );
  });

  it("keeps the parts of an unknown address that matter", () => {
    expect(getUrlKey("https://judge.test/p?id=1&utm_source=x")).toBe(
      getUrlKey("https://judge.test/p/?id=1"),
    );
    expect(getUrlKey("https://judge.test/p?id=1")).not.toBe(
      getUrlKey("https://judge.test/p?id=2"),
    );
  });

  it("knows platforms by host, not by text in the address", () => {
    expect(detectPlatform("https://www.hackerrank.com/challenges/x")).toBe(
      "hackerrank",
    );
    expect(detectPlatform("https://evil.test/leetcode.com")).toBeUndefined();
  });

  it("compares titles without case and punctuation", () => {
    expect(getTitleKey("Two-Sum!")).toBe(getTitleKey("two sum"));
  });
});

describe("problem form", () => {
  it("tidies valid values", () => {
    const parsed = problemSchema.parse(problem);
    expect(parsed.title).toBe("Two Sum");
    expect(parsed.url).toBeNull();
  });

  it.each([
    [{ title: "  " }, "title"],
    [{ url: "javascript:alert(1)" }, "url"],
    [{ topicIds: [] }, "topicIds"],
    [{ solvedOn: "2026-02-30" }, "solvedOn"],
    [{ url: "https://codechef.com/problems/X" }, "platform"],
  ])("rejects %o", (values, path) => {
    expect(firstPath(problemSchema.safeParse({ ...problem, ...values }))).toBe(
      path,
    );
  });
});

describe("status dates", () => {
  const none = { attemptedOn: null, solvedOn: null, reviseOn: null };

  it("fills in today once and keeps a known date", () => {
    const solved = getStatusDates("solved", none, "2026-12-23");
    expect(solved.solvedOn).toBe("2026-12-23");
    expect(getStatusDates("solved", solved, "2026-12-30").solvedOn).toBe(
      "2026-12-23",
    );
  });

  it("clears later dates when going back", () => {
    const solved = {
      attemptedOn: "2026-12-01",
      solvedOn: "2026-12-02",
      reviseOn: "2026-12-09",
    };
    expect(getStatusDates("attempted", solved, "2026-12-23")).toEqual({
      attemptedOn: "2026-12-01",
      solvedOn: null,
      reviseOn: null,
    });
    expect(getStatusDates("not_started", solved, "2026-12-23")).toEqual(none);
  });
});

describe("list parameters", () => {
  it("drops values that do not exist", () => {
    expect(
      parseProblemListParams({
        q: "sum",
        difficulty: "easy,extreme",
        sort: "-password",
        page: "-3",
        topic: "arrays,x' or 1=1",
      }),
    ).toMatchObject({
      search: "sum",
      difficulty: ["easy"],
      sort: "added",
      descending: true,
      page: 1,
      topic: ["arrays"],
    });
  });
});

describe("other forms", () => {
  it("rejects a problem listed twice in a roadmap", () => {
    const section = { title: "A", problemIds: [ID] };
    const result = roadmapSchema.safeParse({
      title: "Mine",
      description: "",
      sections: [section, section],
    });
    expect(firstPath(result)).toBe("sections");
  });

  it("checks profile limits", () => {
    const profile = {
      name: "Asha",
      image: "",
      college: "",
      graduationYear: "2028",
      dailyTarget: "3",
      timeZone: "Asia/Kolkata",
    };
    expect(profileSchema.parse(profile)).toMatchObject({
      graduationYear: 2028,
      dailyTarget: 3,
      college: null,
    });
    for (const [field, value] of [
      ["dailyTarget", "0"],
      ["graduationYear", "20x8"],
      ["timeZone", "Nowhere"],
      ["image", "http://insecure.test/a.png"],
    ]) {
      expect(
        firstPath(profileSchema.safeParse({ ...profile, [field]: value })),
      ).toBe(field);
    }
  });
});

describe("getSafeNextPath", () => {
  it("only follows paths inside the app", () => {
    expect(getSafeNextPath("/problems?q=sum")).toBe("/problems?q=sum");
    for (const value of [
      null,
      "",
      "https://evil.test",
      "//evil.test",
      "/\\evil.test",
      "javascript:alert(1)",
    ]) {
      expect(getSafeNextPath(value)).toBe("/dashboard");
    }
  });
});
