import { CircleCheck, TrendingUp, TriangleAlert } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  masteryLevelLabels,
  type MasteryLevel,
} from "@/features/intelligence/types";

const styles = {
  strong: { icon: CircleCheck, className: "bg-success/10 text-success" },
  improving: { icon: TrendingUp, className: "bg-warning/10 text-warning" },
  weak: {
    icon: TriangleAlert,
    className: "bg-destructive/10 text-destructive",
  },
};

export function LevelBadge({ level }: { level: MasteryLevel | null }) {
  if (!level) return <Badge variant="secondary">No score yet</Badge>;
  const { icon: Icon, className } = styles[level];
  return (
    <Badge variant="outline" className={className}>
      <Icon aria-hidden="true" />
      {masteryLevelLabels[level]}
    </Badge>
  );
}
