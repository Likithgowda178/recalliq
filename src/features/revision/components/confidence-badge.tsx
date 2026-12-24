import { CircleCheck, CircleX, Lightbulb } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { confidenceLabels, type Confidence } from "@/features/revision/types";

export const confidenceIcons = {
  easy: CircleCheck,
  needed_hints: Lightbulb,
  forgot: CircleX,
};

const classes: Record<Confidence, string> = {
  easy: "bg-success/10 text-success",
  needed_hints: "bg-warning/10 text-warning",
  forgot: "bg-destructive/10 text-destructive",
};

export function ConfidenceBadge({ confidence }: { confidence: Confidence }) {
  const Icon = confidenceIcons[confidence];

  return (
    <Badge variant="outline" className={classes[confidence]}>
      <Icon aria-hidden="true" />
      {confidenceLabels[confidence]}
    </Badge>
  );
}
