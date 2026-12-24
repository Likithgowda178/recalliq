import { confidenceRatings } from "@/lib/db/schema/enums";

export { confidenceRatings };

export type Confidence = (typeof confidenceRatings)[number];

export const confidenceLabels: Record<Confidence, string> = {
  easy: "Easy",
  needed_hints: "Needed hints",
  forgot: "Forgot",
};

export const confidenceDescriptions: Record<Confidence, string> = {
  easy: "Solved it independently.",
  needed_hints: "Remembered part of it.",
  forgot: "Could not recall the approach.",
};
