import { roadmapCategories } from "@/lib/db/schema/enums";

export { roadmapCategories };

export type RoadmapCategory = (typeof roadmapCategories)[number];

export const roadmapCategoryLabels: Record<RoadmapCategory, string> = {
  full_course: "Full course",
  interview_prep: "Interview prep",
  quick_prep: "Quick prep",
  custom: "My roadmaps",
};
