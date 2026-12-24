import { z } from "zod";

import { firstParam, type SearchParams } from "@/features/problems/list-params";
import { difficulties, type Difficulty } from "@/features/problems/types";

export type SimilarParams = {
  /** Id of the problem to compare with. */
  problem: string;
  difficulty: Difficulty | "";
  /** Slugs. */
  topic: string;
  pattern: string;
  roadmap: string;
  weakOnly: boolean;
  includeSolved: boolean;
  /** How often the user asked for other problems. */
  batch: number;
};

const idOrEmpty = (value: string) => z.uuid().safeParse(value).data ?? "";

export function parseSimilarParams(params: SearchParams): SimilarParams {
  const difficulty = firstParam(params.difficulty);
  const batch = firstParam(params.batch);
  return {
    problem: idOrEmpty(firstParam(params.problem)),
    difficulty: difficulties.find((option) => option === difficulty) ?? "",
    topic: firstParam(params.topic).slice(0, 60),
    pattern: firstParam(params.pattern).slice(0, 60),
    roadmap: idOrEmpty(firstParam(params.roadmap)),
    weakOnly: firstParam(params.weak) === "1",
    includeSolved: firstParam(params.solved) === "1",
    batch: /^\d{1,4}$/.test(batch) ? Number(batch) : 0,
  };
}
