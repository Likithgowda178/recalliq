import { Badge } from "@/components/ui/badge";
import {
  aiNoteStatusLabels,
  type AiNoteStatus,
} from "@/features/ai-revision/types";

const variants = {
  draft: "outline",
  saved: "default",
  archived: "secondary",
} as const;

export function NoteStatusBadge({ status }: { status: AiNoteStatus }) {
  return <Badge variant={variants[status]}>{aiNoteStatusLabels[status]}</Badge>;
}
