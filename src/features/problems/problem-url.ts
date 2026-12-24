import type { Platform } from "@/features/problems/types";

const hosts: Record<string, Platform> = {
  "leetcode.com": "leetcode",
  "geeksforgeeks.org": "geeksforgeeks",
  "practice.geeksforgeeks.org": "geeksforgeeks",
  "codeforces.com": "codeforces",
  "codechef.com": "codechef",
  "hackerrank.com": "hackerrank",
};

/**
 * Finds the part of the path that names a problem, so that links to its
 * discussion, solution or contest page count as the same problem.
 */
const problemPaths: Partial<
  Record<Platform, (path: string) => string | undefined>
> = {
  leetcode: (path) => path.match(/\/problems\/([^/]+)/)?.[1],
  geeksforgeeks: (path) => path.match(/\/problems\/([^/]+)/)?.[1],
  codeforces: (path) => {
    const match =
      path.match(/\/problemset\/problem\/(\d+)\/([^/]+)/) ??
      path.match(/\/(?:contest|gym)\/(\d+)\/problem\/([^/]+)/);
    return match ? `${match[1]}/${match[2]}` : undefined;
  },
  codechef: (path) => path.match(/\/problems\/([^/]+)/)?.[1],
  hackerrank: (path) => path.match(/\/challenges\/([^/]+)/)?.[1],
};

function parse(value: string) {
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url : null;
  } catch {
    return null;
  }
}

const hostOf = (url: URL) => url.hostname.toLowerCase().replace(/^www\./, "");

export function isHttpUrl(value: string) {
  return parse(value) !== null;
}

/** The platform a link belongs to, or undefined if the site is not known. */
export function detectPlatform(value: string): Platform | undefined {
  const url = parse(value);
  return url ? hosts[hostOf(url)] : undefined;
}

/**
 * Reduces a link to a key that is equal for equal problems. Two links with
 * the same key are treated as duplicates.
 */
export function getUrlKey(value: string): string | null {
  const url = parse(value);
  if (!url) return null;

  const platform = hosts[hostOf(url)];
  const problem = platform && problemPaths[platform]?.(url.pathname);
  if (problem) return `${platform}:${problem.toLowerCase()}`;

  for (const name of [...url.searchParams.keys()]) {
    if (/^(utm_|ref$|fbclid$|gclid$)/i.test(name))
      url.searchParams.delete(name);
  }
  url.searchParams.sort();
  const query = url.searchParams.toString();
  const port = url.port ? `:${url.port}` : "";
  return `${hostOf(url)}${port}${url.pathname.replace(/\/+$/, "")}${query ? `?${query}` : ""}`;
}

/** Ignores case, spaces and punctuation when comparing titles. */
export function getTitleKey(title: string) {
  const key = title
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "");
  return key || title.trim().toLowerCase();
}
