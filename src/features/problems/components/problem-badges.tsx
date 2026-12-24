import { Circle, CircleCheck, CircleDashed } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  difficultyLabels,
  statusLabels,
  type Difficulty,
  type ProblemStatus,
} from "@/features/problems/types";

const difficultyClasses: Record<Difficulty, string> = {
  easy: "bg-success/10 text-success",
  medium: "bg-warning/10 text-warning",
  hard: "bg-destructive/10 text-destructive",
};

export function DifficultyBadge({ difficulty }: { difficulty: Difficulty }) {
  return (
    <Badge variant="outline" className={difficultyClasses[difficulty]}>
      {difficultyLabels[difficulty]}
    </Badge>
  );
}

const statusIcons = {
  not_started: Circle,
  attempted: CircleDashed,
  solved: CircleCheck,
};

export function StatusLabel({ status }: { status: ProblemStatus }) {
  const Icon = statusIcons[status];

  return (
    <span className="inline-flex items-center gap-1.5 text-sm">
      <Icon
        aria-hidden="true"
        className={
          status === "solved"
            ? "size-4 text-success"
            : "size-4 text-muted-foreground"
        }
      />
      {statusLabels[status]}
    </span>
  );
}
