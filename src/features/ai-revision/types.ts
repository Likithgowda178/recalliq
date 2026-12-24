import type {
  aiFailures,
  aiGenerationStatuses,
  aiNoteStatuses,
} from "@/lib/db/schema/enums";

export type AiNoteStatus = (typeof aiNoteStatuses)[number];
export type AiGenerationStatus = (typeof aiGenerationStatuses)[number];
export type AiFailure = (typeof aiFailures)[number];

export const aiNoteStatusLabels: Record<AiNoteStatus, string> = {
  draft: "Draft",
  saved: "Saved",
  archived: "Earlier version",
};

/** Shown to the user. None of them repeats what the AI service answered. */
export const aiFailureMessages: Record<AiFailure, string> = {
  unavailable:
    "The AI service could not be reached or is busy. This attempt does not count. Try again in a few minutes.",
  configuration:
    "The AI service refused the settings of this server. This attempt does not count. Your saved notes still work.",
  timeout: "The AI service took too long to answer. Try again.",
  refused:
    "The AI service declined to write about this input. Check what you entered, then try again.",
  too_long:
    "The answer was too long and was cut off, so it was not kept. Try again with a shorter statement.",
  invalid:
    "The answer was incomplete or in the wrong form, so it was not kept. Try again.",
};
