# Deployment guide

Last updated: 2026-12-24. **RecallIQ has not been deployed yet.** This guide was prepared from the official documentation and from a production build tested on a computer. Follow the [checklist](#final-checklist) before you tell anybody that the app is live.

The settings themselves are described in [production environment](PRODUCTION_ENVIRONMENT.md).

## Where to host it

**Recommendation: Vercel Hobby with Neon Free**, as long as RecallIQ stays a personal, non-commercial project.

|                     | Vercel Hobby                                                                    | Cloudflare Workers with OpenNext                                                                                                                                          |
| ------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Price               | Free                                                                            | The free plan is too small, see below. The paid plan has a monthly fee                                                                                                    |
| Terms               | "personal or non-commercial use" only ([terms](https://vercel.com/legal/terms)) | Read them before you decide                                                                                                                                               |
| Processor time      | 4 CPU-hours a month ([Hobby plan](https://vercel.com/docs/plans/hobby))         | Free: 10 ms for each request ([limits](https://developers.cloudflare.com/workers/platform/limits/)). Rendering a page on the server and hashing a password both need more |
| Longest request     | 300 seconds. Generating AI notes needs up to 100                                | Paid plan: enough                                                                                                                                                         |
| Next.js 16.5        | Runs without changes                                                            | Needs `@opennextjs/cloudflare` 1.21 or newer. Support for `proxy.ts` on Node is experimental                                                                              |
| Database            | Ordinary connections to Neon's pooled address                                   | Needs changes to the connection code, or Hyperdrive                                                                                                                       |
| Changes to RecallIQ | None                                                                            | A new adapter, configuration and another round of tests                                                                                                                   |

Prices and limits change, so read the linked pages before you decide. If RecallIQ earns money, for example through advertising, Vercel Hobby is not allowed any more.

Any server with Node.js 22 also works: `npm ci`, `npm run build`, `npm start`. Put it behind a proxy that handles HTTPS and **overwrites** the `x-forwarded-for` header. Login limits use that address.

## Steps

You need accounts at GitHub, Neon and Vercel. Creating them, and entering secrets, is your part.

### 1. Put the code on GitHub

Commit the stages, push the branches and merge them into `main` through pull requests. Check first that no secret is included:

```powershell
git ls-files .env*
```

It must list `.env.example` and nothing else.

### 2. Create the production database

1. In Neon, create a project in the region nearest to your users. Use another project, or another branch, for development.
2. Copy the pooled and the direct connection string into a new file `.env.production.local`. Git ignores it. Use the names in [production environment](PRODUCTION_ENVIRONMENT.md).
3. Check the file. The command prints no values:

```powershell
npm run check:env -- --production --file=.env.production.local
```

4. Create the tables and load the catalogue. `drizzle.config.ts` prefers variables set in the terminal over `.env.local`, so set the direct address there first:

```powershell
$env:DATABASE_URL_UNPOOLED = Read-Host "Direct connection string of the production database"
```

```powershell
npm run db:migrate
```

```powershell
npm run db:seed
```

```powershell
Remove-Item Env:DATABASE_URL_UNPOOLED
```

### 3. Create the project at Vercel

1. Import the GitHub repository at https://vercel.com/new. Vercel recognises Next.js, so keep the build settings. `vercel.json` puts the servers in Singapore (`sin1`), next to the database.
2. Open **Environment Variables**, choose **Production** only, and paste the contents of `.env.production.local` into the first name field. Do this before you deploy: new or changed variables reach only a new deployment. Without them the public pages open, but registering and logging in fail. A preview deployment must never use the production database. The names are explained in [production environment](PRODUCTION_ENVIRONMENT.md).
3. Deploy. The app takes its address from Vercel, so `BETTER_AUTH_URL` and `NEXT_PUBLIC_APP_URL` are not needed. If you add your own domain later, set both to it and deploy again.

HTTPS is automatic at Vercel, for its own addresses and for your own domain. With an `https://` address, login cookies are `Secure` by themselves.

At Vercel the app closes unused database connections before a server is paused (`attachDatabasePool` in `src/lib/db/index.ts`), as Vercel and Neon advise.

### 4. Check the live app

Work through the [checklist](#final-checklist) on the real address. Login works only on the main address of the project, not on the long addresses that Vercel gives each deployment.

## Later changes

1. Test on a branch: `npm run check`, `npm run build`, `npm run test:e2e`.
2. If the change has a migration, make a Neon snapshot, then run `npm run db:migrate` as in step 2, **before** the new code goes live. Migrations so far only add things, so the old code keeps working meanwhile.
3. Merge into `main`. Vercel deploys it.
4. If something is wrong, choose the previous deployment in Vercel and roll back. This does not undo a migration.

## Errors and logs

- Users see a short message without technical details. Details go to the server log, in Vercel under Logs.
- Failed queries are logged without their values, so notes, email addresses and session tokens do not reach the log.
- A failed AI generation is logged with a status and a code only.
- There is no alarm. On the free plan, open the logs after each deployment and when users report a problem.

## Backup and recovery

| Method                | Covers                                                                                                                     |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Neon restore          | Any moment in the last 6 hours on the free plan ([plans](https://neon.com/docs/introduction/plans))                        |
| Neon snapshot         | One manual snapshot on the free plan. Make it before each migration                                                        |
| Your own `pg_dump`    | As far back as you keep files. Recommended once a week, because 6 hours is short                                           |
| CSV export in the app | Each user's problems, revision history and personal notes. Mistakes, goals, custom roadmaps and AI notes are **not** in it |

With the PostgreSQL tools installed, and the direct address in `$env:DATABASE_URL_UNPOOLED` as in step 2:

```powershell
pg_dump --format=custom --no-owner --file=recalliq.dump $env:DATABASE_URL_UNPOOLED
```

The file contains personal data and password hashes. Keep it encrypted and out of Git.

To recover, restore into a **new, empty** Neon database, check it, and only then point `DATABASE_URL` to it:

```powershell
pg_restore --no-owner --dbname=$env:NEW_DATABASE_URL recalliq.dump
```

Try this once before you need it. It has not been tried for RecallIQ yet.

If a secret leaks, replace it at its source first: the password in Neon, the key at Groq or OpenAI, or a new `BETTER_AUTH_SECRET`, which logs everybody out. Then change the variable at Vercel and deploy again.

## Final checklist

Before deployment:

- [ ] `npm run check`, `npm run build` and `npm run test:e2e` pass
- [ ] `npm run check:env -- --production` reports no error
- [ ] Migrations and catalogue are on the production database
- [ ] Only `.env.example` is in Git
- [ ] Hosting terms fit the use of the app
- [ ] OpenAI has a monthly budget, if it is used

On the live address:

- [ ] `http://` leads to `https://`
- [ ] Register, log out, log in, and stay logged in after closing the browser
- [ ] The session cookie is named `__Secure-better-auth.session_token` and marked `Secure` and `HttpOnly`
- [ ] Add a problem, solve it, revise it, write a note, and find them again after a reload
- [ ] A second account sees none of it
- [ ] Import and export a CSV file
- [ ] Generate, save and edit one AI note, or see the notice that generating is not set up
- [ ] Open the main pages on a phone
- [ ] No red errors in the browser console, and none in the Vercel log
- [ ] Make a backup, and restore it into an empty database once
