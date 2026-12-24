import "server-only";

import { createHash } from "node:crypto";
import OpenAI, {
  APIConnectionTimeoutError,
  APIError,
  APIUserAbortError,
} from "openai";
import { zodTextFormat } from "openai/helpers/zod";

import {
  outputSchema,
  parseContent,
  type AiNoteContent,
} from "@/features/ai-revision/content";
import {
  GROQ_TOKENS_PER_REQUEST,
  MAX_OUTPUT_TOKENS,
  REQUEST_TIMEOUT_MS,
} from "@/features/ai-revision/limits";
import { instructionsFor } from "@/features/ai-revision/prompt";
import type { AiFailure } from "@/features/ai-revision/types";

export type AiConfig = {
  apiKey: string;
  model: string;
  /** Who runs the model. Groq offers OpenAI's open-weight models for free. */
  provider: "openai" | "groq";
};

/** Groq answers in the form of OpenAI's Responses API. */
const GROQ_URL = "https://api.groq.com/openai/v1";
const GROQ_MODEL = "openai/gpt-oss-120b";

/**
 * Null when the server has no key or model. Everything else still works. Groq
 * wins over OpenAI, so that a free key is never passed over for a paid one.
 */
export function getAiConfig(): AiConfig | null {
  const groqKey = process.env.GROQ_API_KEY?.trim();
  if (groqKey) {
    const model = process.env.GROQ_MODEL?.trim() || GROQ_MODEL;
    return { apiKey: groqKey, model, provider: "groq" };
  }
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  const model = process.env.OPENAI_MODEL?.trim();
  return apiKey && model ? { apiKey, model, provider: "openai" } : null;
}

type Usage = { inputTokens: number | null; outputTokens: number | null };
export type AiResult = Usage &
  (
    | { ok: true; content: AiNoteContent }
    | { ok: false; failure: AiFailure; detail: string }
  );

const NO_USAGE: Usage = { inputTokens: null, outputTokens: null };

function describeError(error: unknown): { failure: AiFailure; detail: string } {
  if (
    error instanceof APIConnectionTimeoutError ||
    error instanceof APIUserAbortError ||
    (error instanceof Error && error.name === "TimeoutError")
  ) {
    return { failure: "timeout", detail: "timeout" };
  }
  if (error instanceof APIError) {
    // The message can repeat parts of the request, so only codes are kept.
    if (error.code === "json_validate_failed") {
      return { failure: "invalid", detail: error.code };
    }
    // More than Groq's free plan takes in one minute.
    if (error.status === 413) return { failure: "too_long", detail: "413" };
    const detail = `status ${error.status ?? "none"}, code ${error.code ?? "none"}`;
    const isOurs =
      error.status !== undefined &&
      error.status >= 400 &&
      error.status < 500 &&
      ![408, 409, 429].includes(error.status);
    return {
      failure:
        isOurs || error.code === "insufficient_quota"
          ? "configuration"
          : "unavailable",
      detail,
    };
  }
  return {
    failure: "unavailable",
    detail: error instanceof Error ? error.name : "unknown",
  };
}

/** What the free minute leaves for the answer. A token has about 4 letters. */
const outputTokensLeft = (request: string) =>
  Math.max(1000, GROQ_TOKENS_PER_REQUEST - Math.ceil(request.length / 3.5));

/** Asks for one note. It never throws, and never returns unchecked output. */
export async function requestNote(
  { apiKey, model, provider }: AiConfig,
  input: string,
  userId: string,
): Promise<AiResult> {
  // One more try for a dropped connection or a busy service.
  const isGroq = provider === "groq";
  const client = new OpenAI({
    apiKey,
    maxRetries: 1,
    ...(isGroq ? { baseURL: process.env.GROQ_BASE_URL || GROQ_URL } : {}),
  });
  const instructions = instructionsFor(input);
  const format = zodTextFormat(outputSchema, "revision_note");
  try {
    const response = await client.responses.create(
      {
        model,
        instructions,
        input,
        text: { format },
        ...(isGroq
          ? {
              reasoning: { effort: "medium" },
              max_output_tokens: outputTokensLeft(
                instructions + input + JSON.stringify(format.schema),
              ),
            }
          : {
              max_output_tokens: MAX_OUTPUT_TOKENS,
              // OpenAI should not keep the text for later requests.
              store: false,
              // Lets OpenAI act on one abusive account without knowing who it
              // is. Groq supports neither of these two.
              safety_identifier: createHash("sha256")
                .update(userId)
                .digest("hex"),
            }),
      },
      // Covers both tries together.
      { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) },
    );
    const usage = {
      inputTokens: response.usage?.input_tokens ?? null,
      outputTokens: response.usage?.output_tokens ?? null,
    };
    const fail = (failure: AiFailure, detail: string): AiResult => ({
      ok: false,
      failure,
      detail,
      ...usage,
    });

    if (response.status === "incomplete") {
      const reason = response.incomplete_details?.reason;
      return fail(
        reason === "content_filter" ? "refused" : "too_long",
        `incomplete: ${reason}`,
      );
    }
    if (response.status !== "completed") {
      return fail("unavailable", `response ${response.status}`);
    }
    const parts = response.output.flatMap((item) =>
      item.type === "message" ? item.content : [],
    );
    if (parts.some(({ type }) => type === "refusal")) {
      return fail("refused", "refusal");
    }

    const content = parseContent(
      parts.map((part) => ("text" in part ? part.text : "")).join(""),
    );
    if (!content) return fail("invalid", "output does not match the schema");
    return { ok: true, content, ...usage };
  } catch (error) {
    return { ok: false, ...describeError(error), ...NO_USAGE };
  }
}
