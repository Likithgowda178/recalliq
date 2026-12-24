import type { AiNoteStatus } from "@/features/ai-revision/types";
import {
  firstParam,
  parsePage,
  type SearchParams,
} from "@/features/problems/list-params";
import { aiNoteStatuses } from "@/lib/db/schema/enums";

export type AiNoteListParams = {
  search: string;
  status: AiNoteStatus | "";
  page: number;
};

export function parseAiNoteListParams(params: SearchParams): AiNoteListParams {
  const status = firstParam(params.status);
  return {
    search: firstParam(params.q).slice(0, 200),
    status: aiNoteStatuses.find((option) => option === status) ?? "",
    page: parsePage(params.page),
  };
}
