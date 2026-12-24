import { z } from "zod";

/*
 * The shape of an AI note. `outputSchema` is what the model has to follow. It
 * can only use what JSON Schema can say. `contentSchema` then checks and tidies
 * the answer, and it also checks what the user types when editing a note.
 */

const questionShape = { question: z.string(), answer: z.string() };

export const outputSchema = z.object({
  problemOverview: z
    .string()
    .describe("What the problem asks, in two to four plain sentences."),
  keyConcept: z
    .string()
    .describe("The one idea that has to be understood to solve it."),
  intuition: z.string().describe("Why the approach works, for a beginner."),
  approach: z
    .array(z.string())
    .describe("The approach, one step in each entry, without numbers."),
  patternIdentification: z
    .string()
    .describe("The problem-solving pattern, and why this problem fits it."),
  patternRecognition: z
    .array(z.string())
    .describe("Clues in a problem statement that point to this pattern."),
  whenToUse: z.array(z.string()).describe("When the pattern is a good choice."),
  whenNotToUse: z
    .array(z.string())
    .describe("When the pattern fails, and what fits better."),
  tricks: z
    .array(z.string())
    .describe("Tricks that hold for the pattern in general."),
  problemObservations: z
    .array(z.string())
    .describe("Observations that hold for this problem only."),
  edgeCases: z.array(z.string()).describe("Inputs that need care, and why."),
  timeComplexity: z
    .string()
    .describe("Time complexity with its reason, or what is unknown."),
  spaceComplexity: z
    .string()
    .describe("Extra space with its reason, or what is unknown."),
  commonMistakes: z
    .array(z.string())
    .describe("Mistakes people make here, and how to avoid each."),
  quickRevision: z
    .array(z.string())
    .describe("Three to six short lines to read just before an interview."),
  selfAssessment: z
    .array(z.object(questionShape))
    .describe("Three to six questions that test understanding, with answers."),
  uncertainties: z
    .array(z.string())
    .describe(
      "What you could not know or are unsure about. Empty if there is nothing.",
    ),
});

const MAX_TEXT = 3000;
const MAX_ENTRY = 1000;
const MAX_ENTRIES = 20;

const text = z
  .string()
  .trim()
  .min(1, "This part cannot be empty.")
  .max(MAX_TEXT, `Use at most ${MAX_TEXT.toLocaleString("en")} characters.`);

/** Entries are edited one on each line, so a line break cannot be in one. */
const entries = z
  .array(z.string())
  .transform((items) =>
    items.map((item) => item.replace(/\s+/g, " ").trim()).filter(Boolean),
  )
  .refine((items) => items.length <= MAX_ENTRIES, {
    message: `Use at most ${MAX_ENTRIES} lines.`,
  })
  .refine((items) => items.every((item) => item.length <= MAX_ENTRY), {
    message: `Use at most ${MAX_ENTRY.toLocaleString("en")} characters in a line.`,
  });
const requiredEntries = entries.refine((items) => items.length > 0, {
  message: "This part cannot be empty.",
});

export const contentSchema = z.object({
  problemOverview: text,
  keyConcept: text,
  intuition: text,
  approach: requiredEntries,
  patternIdentification: text,
  patternRecognition: requiredEntries,
  whenToUse: requiredEntries,
  whenNotToUse: requiredEntries,
  tricks: entries,
  problemObservations: entries,
  edgeCases: requiredEntries,
  timeComplexity: text,
  spaceComplexity: text,
  commonMistakes: requiredEntries,
  quickRevision: requiredEntries,
  selfAssessment: z
    .array(z.object({ question: text, answer: text }))
    .min(1, "Keep at least one question.")
    .max(MAX_ENTRIES, `Use at most ${MAX_ENTRIES} questions.`),
  uncertainties: entries,
});

export type AiNoteContent = z.output<typeof contentSchema>;

/** Returns null for anything that is not a complete note. */
export function parseContent(json: string): AiNoteContent | null {
  try {
    const parsed = contentSchema.safeParse(JSON.parse(json));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

type FieldOf<Value> = {
  [Key in keyof AiNoteContent]: AiNoteContent[Key] extends Value ? Key : never;
}[keyof AiNoteContent];
export type TextField = FieldOf<string>;
export type ListField = FieldOf<string[]>;

type Part =
  | { kind: "text"; field: TextField; label?: string }
  | { kind: "list" | "steps"; field: ListField; label?: string }
  | { kind: "questions"; field: "selfAssessment"; label?: string };

/** The required sections, in the order they are shown and edited. */
export const sections: { title: string; parts: Part[] }[] = [
  {
    title: "Brief problem overview",
    parts: [{ kind: "text", field: "problemOverview" }],
  },
  {
    title: "Important concept",
    parts: [{ kind: "text", field: "keyConcept" }],
  },
  { title: "Intuition", parts: [{ kind: "text", field: "intuition" }] },
  {
    title: "Step-by-step approach",
    parts: [{ kind: "steps", field: "approach" }],
  },
  {
    title: "Pattern identification",
    parts: [{ kind: "text", field: "patternIdentification" }],
  },
  {
    title: "Pattern recognition clues",
    parts: [{ kind: "list", field: "patternRecognition" }],
  },
  {
    title: "When to use the pattern",
    parts: [{ kind: "list", field: "whenToUse" }],
  },
  {
    title: "When not to use the pattern",
    parts: [{ kind: "list", field: "whenNotToUse" }],
  },
  {
    title: "Important tricks and observations",
    parts: [
      { kind: "list", field: "tricks", label: "For the pattern in general" },
      {
        kind: "list",
        field: "problemObservations",
        label: "For this problem only",
      },
    ],
  },
  { title: "Edge cases", parts: [{ kind: "list", field: "edgeCases" }] },
  {
    title: "Time complexity",
    parts: [{ kind: "text", field: "timeComplexity" }],
  },
  {
    title: "Space complexity",
    parts: [{ kind: "text", field: "spaceComplexity" }],
  },
  {
    title: "Common mistakes",
    parts: [{ kind: "list", field: "commonMistakes" }],
  },
  {
    title: "Quick revision summary",
    parts: [{ kind: "list", field: "quickRevision" }],
  },
  {
    title: "Self-assessment",
    parts: [{ kind: "questions", field: "selfAssessment" }],
  },
  {
    title: "What the AI was unsure about",
    parts: [{ kind: "list", field: "uncertainties" }],
  },
];
