import { mistakeCategories } from "@/lib/db/schema/enums";

export { mistakeCategories };

export type MistakeCategory = (typeof mistakeCategories)[number];

export const mistakeCategoryLabels: Record<MistakeCategory, string> = {
  conceptual: "Conceptual mistake",
  wrong_approach: "Wrong approach",
  logic_error: "Logic error",
  implementation_error: "Implementation error",
  edge_case: "Edge-case failure",
  time_limit: "Time Limit Exceeded",
  memory_limit: "Memory Limit Exceeded",
  complexity: "Complexity misunderstanding",
  debugging: "Debugging issue",
};
