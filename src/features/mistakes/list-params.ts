import {
  mistakeCategories,
  type MistakeCategory,
} from "@/features/mistakes/types";
import {
  firstParam,
  parsePage,
  type SearchParams,
} from "@/features/problems/list-params";

export type MistakeListParams = {
  search: string;
  category: MistakeCategory | "";
  /** Topic slug. */
  topic: string;
  tag: string;
  page: number;
};

export function parseMistakeListParams(
  params: SearchParams,
): MistakeListParams {
  const category = firstParam(params.category);
  return {
    search: firstParam(params.q).slice(0, 200),
    category: mistakeCategories.find((option) => option === category) ?? "",
    topic: firstParam(params.topic).slice(0, 60),
    tag: firstParam(params.tag).slice(0, 40),
    page: parsePage(params.page),
  };
}
