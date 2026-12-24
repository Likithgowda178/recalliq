# Understanding the code

For the project team, before the presentation. The college guidelines ask students to understand the implementation. Read each answer, open the file it names, and explain it in your own words.

## The AI part

**Which OpenAI tool is used?** `gpt-oss-120b`, OpenAI's open-weight model. Groq runs it on a free plan. The request has the format of the OpenAI Responses API and is sent with OpenAI's own library. See `src/features/ai-revision/openai.ts`.

**Why is it not ChatGPT or an OpenAI key?** OpenAI's own service has to be paid for. An open-weight model is one whose trained parameters are published, so other companies can run it. The code also supports an OpenAI key.

**What is sent to the model?** Three things: fixed instructions, the student's input as JSON, and the form the answer must have. See `instructions` and `buildInput` in `prompt.ts`, and `outputSchema` in `content.ts`.

**What is prompt engineering here?** The instructions say who the reader is, how to write, and what to do when something is missing or wrong. For example, the model must not guess limits on the input, and it must say whether the student's approach is right.

**What are Structured Outputs?** The model has to answer in JSON that fits a schema. So the app always gets the same 15 sections, and can show and edit each one.

**Why does the app check the answer again?** The schema cannot say that a text may not be empty or too long. `parseContent` checks that with Zod. An answer that fails is dropped.

**What is prompt injection, and what is done about it?** A pasted text can contain orders such as "ignore your instructions". The input is sent as JSON and described as data, not orders. If the model were still misled, only that student's own draft would be affected.

**What stops too many requests?** `startGeneration` in `service.ts` allows 5 notes in an hour and 15 in 24 hours for each student, and one at a time.

**Can the AI be wrong?** Yes. That is why each note is a draft that a student has to read and save.

## The rest

**How is the next revision date chosen?** The gaps are 1, 3, 7, 14, 30 and 60 days. "Easy" moves one gap up, "Needed hints" one down, and "Forgot" back to the first. No AI is used. See `src/features/revision/scheduling.ts`.

**What happens when a form is sent?** The browser calls a server action. `runUserAction` finds the user from the session, checks the input with Zod, limits how often it is called, and then calls the feature's service, which talks to the database.

**How is one student's data kept from another?** Each query filters by the user of the session. The browser never sends a user id.

**Where is the API key?** In `.env.local` on the server. Git ignores this file, and it must not be submitted.

**How was it tested?** Unit and database tests with Vitest, and browser tests with Playwright. They use a stand-in for the AI, so that they are free and give the same result each time. Real AI notes were judged separately. See the [testing report](TESTING_REPORT.md).

## Try it yourself

1. Change one line of `instructions`, generate the same note again and compare.
2. Leave out the constraints, and look at "What the AI was unsure about".
3. Enter an approach with a wrong complexity, and look at "Common mistakes".
