# Production environment

Last updated: 2026-12-24

Enter these at the hosting platform, never in a file that Git stores and never in a chat. `npm run check:env -- --production` finds missing and unsafe values without printing them.

| Variable                | Needed                | Secret | Value                                                                                                      |
| ----------------------- | --------------------- | ------ | ---------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`          | Yes                   | Yes    | Neon's **pooled** address, with `sslmode=require` or `verify-full`                                         |
| `BETTER_AUTH_SECRET`    | Yes                   | Yes    | At least 32 random characters, different from development                                                  |
| `BETTER_AUTH_URL`       | Not at Vercel         | No     | The public address, such as `https://recalliq.example`, without a path. At Vercel only for your own domain |
| `NEXT_PUBLIC_APP_URL`   | Not at Vercel         | No     | The same address. It is read while building                                                                |
| `DATABASE_POOL_MAX`     | Recommended           | No     | `5` on Vercel, where many small servers can run at once. 10 when empty                                     |
| `GROQ_API_KEY`          | No                    | Yes    | A free Groq key. It is used in place of the two OpenAI settings                                            |
| `GROQ_MODEL`            | No                    | No     | `openai/gpt-oss-120b` when empty                                                                           |
| `OPENAI_API_KEY`        | No                    | Yes    | A key of a project made only for RecallIQ                                                                  |
| `OPENAI_MODEL`          | No                    | No     | A model with Structured Outputs                                                                            |
| `OPENAI_DAILY_LIMIT`    | No                    | No     | Generations for all users in 24 hours. 200 when empty, 0 turns generating off                              |
| `DATABASE_URL_UNPOOLED` | On your computer only | Yes    | Neon's direct address, for migrations. The running app does not use it, so leave it out at Vercel          |

Make a secret with:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Do not set `OPENAI_BASE_URL`. The OpenAI library reads it, and tests use it to talk to a stand-in.

## Separate environments

|            | Development                                 | Production             |
| ---------- | ------------------------------------------- | ---------------------- |
| Database   | `npm run db:local`, or its own Neon project | Its own Neon project   |
| Secret     | Its own                                     | Its own                |
| OpenAI key | None, or its own with a small budget        | Its own, with a budget |
| Address    | `http://localhost:3000`                     | `https://`             |

Automated tests bring their own database, secret and stand-in for OpenAI. They use none of the above.

## Groq

Groq runs OpenAI's open-weight models on a free plan. Create a key at https://console.groq.com/keys. On 2026-12-24 the free plan answered with a limit of 100 requests in a day and 8,000 tokens in a minute, for all users together. One note uses about 2,500 tokens or more, so notes that several people generate in the same minute can fail with "is busy". Groq calls its Responses API [a beta](https://console.groq.com/docs/responses-api). Set `OPENAI_DAILY_LIMIT` to 90 or less, so that users see RecallIQ's own message before Groq refuses.

By default Groq does not keep inputs and outputs, except for up to 30 days to look into errors and abuse ([source](https://console.groq.com/docs/your-data)).

## OpenAI

1. Create a project and a key at https://platform.openai.com, and set a monthly budget there. The limits inside RecallIQ are a second line of defence.
2. Choose a model from the [list](https://developers.openai.com/api/docs/models). At the time of writing, `gpt-6-luna` is the cheapest that fits, at $0.10 for a million input tokens and $0.50 for a million output tokens ([page](https://developers.openai.com/api/docs/models/gpt-6-luna)). It has not been tried with RecallIQ yet, so judge the first notes yourself.
3. One generation reads at most about 6,000 tokens and writes at most 12,000. With that model the worst case is under one US cent for each attempt. A failed attempt is tried once more at most.

Without a key, or without a model, the studio says that generating is not set up. Notes that exist can still be read and edited.

## Accounts and cookies

- Sessions last 7 days and are extended while they are used.
- Cookies are `HttpOnly` and `SameSite=Lax`. With an `https://` address they are also `Secure`.
- Logins are accepted only from `BETTER_AUTH_URL`. A preview address or a second domain needs a change in `src/lib/auth/index.ts` (`trustedOrigins`).
- Login attempts are limited for each network address, and actions for each user. The counters are in the database.

## Neon

The free plan pauses the database after 5 minutes without use, so the first page after a pause takes longer. Limits are listed at https://neon.com/docs/introduction/plans.
