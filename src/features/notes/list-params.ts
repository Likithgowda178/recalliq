import {
  firstParam,
  parsePage,
  type SearchParams,
} from "@/features/problems/list-params";

export type NoteListParams = {
  search: string;
  tag: string;
  /** Topic slug. */
  topic: string;
  favoritesOnly: boolean;
  page: number;
};

export function parseNoteListParams(params: SearchParams): NoteListParams {
  return {
    search: firstParam(params.q).slice(0, 200),
    tag: firstParam(params.tag).slice(0, 40),
    topic: firstParam(params.topic).slice(0, 60),
    favoritesOnly: firstParam(params.favorites) === "1",
    page: parsePage(params.page),
  };
}
