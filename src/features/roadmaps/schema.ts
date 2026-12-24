import { z } from "zod";

export const roadmapSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Enter a name for the roadmap.")
      .max(120, "Use at most 120 characters."),
    description: z
      .string()
      .trim()
      .max(500, "Use at most 500 characters.")
      .transform((value) => value || null),
    sections: z
      .array(
        z.object({
          title: z
            .string()
            .trim()
            .min(1, "Give every topic a name.")
            .max(120, "Use at most 120 characters for a topic name."),
          problemIds: z.array(z.uuid()),
        }),
      )
      .min(1, "Add at least one topic.")
      .max(60, "Use at most 60 topics."),
  })
  .superRefine(({ sections }, context) => {
    const ids = sections.flatMap(({ problemIds }) => problemIds);
    if (ids.length > 1000) {
      context.addIssue({
        code: "custom",
        path: ["sections"],
        message: "A roadmap can hold at most 1000 problems.",
      });
    }
    if (new Set(ids).size !== ids.length) {
      context.addIssue({
        code: "custom",
        path: ["sections"],
        message: "A problem can appear only once in a roadmap.",
      });
    }
  });

export const roadmapIdSchema = z.uuid();

export const updateRoadmapSchema = z.object({
  roadmapId: roadmapIdSchema,
  roadmap: roadmapSchema,
});

export type RoadmapInput = z.output<typeof roadmapSchema>;
