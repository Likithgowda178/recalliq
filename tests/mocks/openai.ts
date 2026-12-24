import { createServer, type ServerResponse } from "node:http";

import type { AiNoteContent } from "@/features/ai-revision/content";

/** A complete note, as the model would return it. */
export const exampleNote: AiNoteContent = {
  problemOverview: "Find two numbers in a list that add up to a target.",
  keyConcept: "A hash map answers `target - x` in constant time.",
  intuition: "Each number has exactly one partner, so remember what you saw.",
  approach: ["Walk through the list once.", "Look up `target - x` in the map."],
  patternIdentification: "Hashing, because the partner is known in advance.",
  patternRecognition: ["The task asks for a pair with a fixed sum."],
  whenToUse: ["You need fast lookups of earlier values."],
  whenNotToUse: ["The list is sorted, where two pointers need less space."],
  tricks: ["Store the index together with the value."],
  problemObservations: ["The same entry must not be used twice."],
  edgeCases: ["The same number twice, such as 3 and 3 for target 6."],
  timeComplexity: "O(n), because each number is visited once.",
  spaceComplexity: "O(n) for the map, in the worst case n*m*1 entries.",
  commonMistakes: ["Adding the number before looking up its partner."],
  quickRevision: ["Look up first, then store."],
  selfAssessment: [
    { question: "Why look up first?", answer: "To avoid pairing with itself." },
  ],
  uncertainties: ["The constraints were not given."],
};

type RequestBody = {
  model?: string;
  input?: string;
  instructions?: string;
  store?: boolean;
  safety_identifier?: string;
  max_output_tokens?: number;
  text?: { format?: { type?: string; strict?: boolean } };
};

const message = (content: object) => ({
  id: "msg_1",
  type: "message",
  role: "assistant",
  status: "completed",
  content: [content],
});
const outputText = (text: string) =>
  message({ type: "output_text", text, annotations: [] });

/** Words in the input, such as a problem title, choose what goes wrong. */
function respond(input: string): { status: number; body: object } {
  const completed = (output: object, more: object = {}) => ({
    status: 200,
    body: {
      id: "resp_1",
      object: "response",
      status: "completed",
      error: null,
      incomplete_details: null,
      output: [output],
      usage: { input_tokens: 900, output_tokens: 1200, total_tokens: 2100 },
      ...more,
    },
  });
  const failed = (status: number, code: string) => ({
    status,
    // The real service can quote the request. That text must never be shown.
    body: { error: { message: `SECRET DETAIL ${input}`, code, type: code } },
  });

  if (input.includes("mock-outage")) return failed(503, "server_error");
  if (input.includes("mock-bad-key")) return failed(401, "invalid_api_key");
  if (input.includes("mock-quota")) return failed(429, "insufficient_quota");
  if (input.includes("mock-busy")) return failed(429, "rate_limit_exceeded");
  if (input.includes("mock-schema")) return failed(400, "json_validate_failed");
  if (input.includes("mock-too-large")) {
    return failed(413, "rate_limit_exceeded");
  }
  if (input.includes("mock-malformed")) {
    return completed(outputText('{"problemOverview": "RAW BROKEN JSON'));
  }
  if (input.includes("mock-empty-part")) {
    return completed(
      outputText(JSON.stringify({ ...exampleNote, intuition: " " })),
    );
  }
  if (input.includes("mock-refusal")) {
    return completed(message({ type: "refusal", refusal: "RAW REFUSAL" }));
  }
  if (input.includes("mock-cut-off")) {
    return completed(outputText('{"problemOverview": "RAW'), {
      status: "incomplete",
      incomplete_details: { reason: "max_output_tokens" },
    });
  }
  // Every second answer differs, so a test can tell two generations apart.
  const isSecond = input.includes("second try");
  return completed(
    outputText(
      JSON.stringify({
        ...exampleNote,
        keyConcept: isSecond
          ? "The second version of the concept."
          : exampleNote.keyConcept,
      }),
    ),
  );
}

/**
 * Stands in for the OpenAI Responses API. It refuses requests that do not have
 * the documented shape, and keeps what it received for tests to look at.
 */
export async function startOpenAiMock(port = 0, delay = 0) {
  const received: RequestBody[] = [];
  const server = createServer((request, response) => {
    const chunks: Buffer[] = [];
    request.on("data", (chunk: Buffer) => chunks.push(chunk));
    request.on("end", () => {
      const send = (status: number, body: object, target: ServerResponse) => {
        target.writeHead(status, { "Content-Type": "application/json" });
        target.end(JSON.stringify(body));
      };
      if (request.method === "GET") return send(200, { ok: true }, response);

      const body = JSON.parse(
        Buffer.concat(chunks).toString("utf8"),
      ) as RequestBody;
      received.push(body);
      const isValid =
        request.url === "/v1/responses" &&
        request.headers.authorization?.startsWith("Bearer ") &&
        body.model &&
        body.instructions &&
        body.input &&
        // Groq refuses these two fields, and OpenAI needs them.
        (body.model.startsWith("openai/")
          ? !("store" in body) && !("safety_identifier" in body)
          : body.store === false) &&
        body.text?.format?.type === "json_schema" &&
        body.text.format.strict === true;
      const answer = isValid
        ? respond(body.input!)
        : { status: 400, body: { error: { message: "Unexpected request" } } };
      setTimeout(() => send(answer.status, answer.body, response), delay);
    });
  });
  await new Promise<void>((resolve) =>
    server.listen(port, "127.0.0.1", resolve),
  );
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("No port");
  return {
    url: `http://127.0.0.1:${address.port}/v1`,
    received,
    close: () =>
      new Promise<void>((resolve) => {
        server.closeAllConnections();
        server.close(() => resolve());
      }),
  };
}
