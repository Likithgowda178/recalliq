/** Generations one user can start. Saved notes can be read without limit. */
export const HOURLY_LIMIT = 5;
export const DAILY_LIMIT = 15;
/** For all users together, unless OPENAI_DAILY_LIMIT says otherwise. */
export const DEFAULT_APP_DAILY_LIMIT = 200;

/** How long one request to the AI service may take. */
export const REQUEST_TIMEOUT_MS = 100_000;
/**
 * A generation still marked as running after this long was cut off, for
 * example by a restart. It is longer than any request can take, and longer
 * than `maxDuration` of the page that starts it.
 */
export const STALE_AFTER_MS = 150_000;

/** Tokens the model may write, its own reasoning included. */
export const MAX_OUTPUT_TOKENS = 12_000;
/** Groq's free plan allows 8,000 tokens in a minute, for input and output. */
export const GROQ_TOKENS_PER_REQUEST = 7800;

/** Characters of input. */
export const MAX_STATEMENT = 6000;
export const MAX_CONSTRAINTS = 1500;
export const MAX_APPROACH = 3000;
export const MAX_OBSERVATIONS = 4000;
