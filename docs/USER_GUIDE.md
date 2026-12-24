# User guide

RecallIQ keeps track of the DSA problems you solve, and brings each one back just before you would forget it. It is free.

## Start

1. **Register** with a name, an email address and a password. Keep the password safe: there is no way yet to reset a forgotten one.
2. Open **Settings** and check your time zone and daily target. "Today" and your streaks depend on the time zone.
3. Start a roadmap, add a problem, or import a CSV file.

## Every day

1. **Dashboard** shows what is due, your streak and recent work.
2. **Daily Revision** lists today's problems. Start recall mode, solve the problem from memory, then show the answers.
3. Rate it: _Easy_, _Needed hints_ or _Forgot_. The rating sets the next date. You can change the intervals in Settings.
4. Solve something new, and mark it as solved. Its first revision is planned by itself.

## The sections

| Section             | Use it to                                                                                    |
| ------------------- | -------------------------------------------------------------------------------------------- |
| Roadmaps            | Follow Blind 75 and other lists, or build your own. A solved problem counts in every roadmap |
| Problems            | Add, search, filter and edit problems, with complexities and remarks                         |
| My Notes            | Write in your own words, with code, tags and links to problems                               |
| Analytics           | See activity, topics, difficulty, revision results and streaks                               |
| Pattern Mastery     | See which of 16 patterns are strong or weak. A score appears after 3 solved problems         |
| Mistake Journal     | Record what went wrong and how to prevent it                                                 |
| Similar Problems    | Get suggestions, with the reason for each                                                    |
| Interview Readiness | See an estimate from your own practice. It does not predict an interview                     |
| Study Calendar      | Plan daily and weekly goals next to your revisions                                           |
| AI Revision Studio  | Have revision notes drafted for one problem                                                  |

## Personal notes and AI notes

They are two separate things. **Personal notes** are yours, and AI never changes them. **AI notes** are kept in AI Revision Studio and marked as written by AI.

To make AI notes:

1. Open **AI Revision Studio** and choose **Generate notes**, or open a problem and choose **Generate**.
2. Paste the statement and the constraints if you can. Without them the notes are more general, and they say what is missing. You can add your approach, and tick the box to send your own remarks and notes along.
3. Press **Generate AI Revision Notes**. Nothing is sent before that. It takes up to two minutes, and you may leave the page.
4. Read the **draft**. AI can be wrong, above all about complexities and edge cases. Edit it, then **Save** or **Discard** it.

What you enter is sent to the AI service. The form names it: Groq, which runs a model from OpenAI, or OpenAI itself. Do not include anything private.

**Regenerate** writes a new draft. Your saved notes stay in use until you choose **Approve and replace**, and after that they remain as an earlier version that you can bring back. In recall mode, the quick summary of your saved AI notes appears with the other answers.

You can generate 5 notes in an hour and 15 in 24 hours. Reading and editing has no limit. If the studio says that generating is not set up, the server has no key for an AI service. Everything else works without it.

## Import and export

- **Problems > Import** reads a CSV file of up to 1 MB and 2,000 rows. Match the columns, check the preview, then confirm. Rows with errors are left out, and you can download them.
- **Problems > Export** downloads problems, revision history or personal notes. Mistakes, goals, roadmaps and AI notes are not included.

## Your data

Only you can see your records. Under **Settings** you can change your password, log out other devices, or delete your account. Deleting removes your records at once and cannot be undone, so export first.

## If something goes wrong

| What you see                        | What to do                                              |
| ----------------------------------- | ------------------------------------------------------- |
| Too many requests                   | Wait a minute                                           |
| Your session has ended              | Log in again                                            |
| The AI service could not be reached | Try again later. This attempt does not count            |
| The AI's answer had the wrong form  | Generate again, with the statement if you left it out   |
| The first page of the day is slow   | The free database was asleep. The next pages are faster |
