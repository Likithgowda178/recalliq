import {
  difficulties,
  platforms,
  problemStatuses,
} from "@/features/problems/types";

export const problemSorts = [
  "title",
  "platform",
  "difficulty",
  "status",
  "added",
] as const;
export type ProblemSort = (typeof problemSorts)[number];

export type ProblemListParams = {
  search: string;
  platform: (typeof platforms)[number][];
  difficulty: (typeof difficulties)[number][];
  status: (typeof problemStatuses)[number][];
  /** Topic slugs. */
  topic: string[];
  sort: ProblemSort;
  descending: boolean;
  page: number;
};

export const PROBLEMS_PAGE_SIZE = 20;

export type SearchParams = Record<string, string | string[] | undefined>;

export const firstParam = (value: string | string[] | undefined) =>
  (Array.isArray(value) ? value[0] : value) ?? "";

/** Filters are comma-separated. Unknown values are dropped, not reported. */
function pick<Option extends string>(
  value: string | string[] | undefined,
  options: readonly Option[],
) {
  const wanted = firstParam(value).split(",");
  return options.filter((option) => wanted.includes(option));
}

export function parsePage(value: string | string[] | undefined) {
  const page = Number(firstParam(value));
  return Number.isInteger(page) && page > 0 && page <= 100_000 ? page : 1;
}

export function parseProblemListParams(
  params: SearchParams,
): ProblemListParams {
  const rawSort = firstParam(params.sort);
  const descending = rawSort.startsWith("-");
  const name = descending ? rawSort.slice(1) : rawSort;
  const sort = problemSorts.find((option) => option === name);

  return {
    search: firstParam(params.q).slice(0, 200),
    platform: pick(params.platform, platforms),
    difficulty: pick(params.difficulty, difficulties),
    status: pick(params.status, problemStatuses),
    topic: firstParam(params.topic)
      .split(",")
      .filter((slug) => /^[a-z0-9-]{1,60}$/.test(slug))
      .slice(0, 50),
    sort: sort ?? "added",
    descending: sort ? descending : true,
    page: parsePage(params.page),
  };
}
