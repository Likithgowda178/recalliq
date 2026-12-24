import { startOpenAiMock } from "./openai";

/** The mock as a program of its own, for the browser tests. */
startOpenAiMock(Number(process.env.OPENAI_MOCK_PORT), 700).then(
  ({ url }) => console.log(`OpenAI mock ready at ${url}`),
  (error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  },
);
