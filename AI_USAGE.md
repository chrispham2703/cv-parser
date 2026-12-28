# How I used AI

I used AI for most of this project. This page says where, how I checked it, and what went wrong.

## Tools

| Tool | Used for |
| --- | --- |
| **Claude Code** | Wrote most of the code, the tests and the first drafts of the design docs |
| **Claude (chat)** | Planned the work with me, explained concepts,, made the fake CVs for hand testing. |
| **Groq, `openai/gpt-oss-120b`** | Runs inside the app: splits the CV text into sections |

## How I worked

1. **Design first.** Each feature has a doc in `docs/`. I answered its open questions and approved it before any code was written.
2. **Small steps.** One part at a time, with tests, on its own branch.
3. **A separate reviewer.** Before merging the bigger features, a `code-reviewer` subagent read the changes in a fresh session. I adapted it from my earlier project, Postie.
4. **Try it by hand.** The tests use a fake AI, so I also ran made-up CVs and my own CV through the real one.
5. **Rules in code, not in the AI's memory.** `CLAUDE.md` holds the project rules, but the important ones are enforced by CI, Zod and tests.

## Main example: the phone number check

I wanted a warning when the AI copies a phone number wrongly.

1. **The first version passed all 41 tests but was wrong.** It only asked "are these digits somewhere in the CV?". So `0400 123` passed when the CV said `0400 123 456`.
2. **The fix was more than 30 lines of rules** that guessed where each number starts and ends. It was too complex for me to explain, and the reviewer found that it flagged correct numbers, such as `Quan 1. 0900 000 000`.
3. **I rejected it.** We replaced it with one short check: find the exact digits, with no other digit right beside them.

What I learned: code that is hard to explain is often answering a harder question than it needs to.

## Bugs I found by hand, while every test was green

- **The summary went into the wrong field.** With the real AI, the "Profile" paragraph landed in the notes. The prompt had never said what a summary is. Now it lists which headings mean which section.
- **Two columns were mixed together.** In one CV, a skill became a job title, and a second school appeared that didn't exist. The AI wasn't the cause: my PDF reader turned the gap between columns into a single space. Now it keeps the gap.

## Bugs the reviewer found

- An open "Remove?" question could jump to a different job after reordering, so the wrong one could be deleted.
- The upload screen could say the CV was saved when the browser had refused to save it.
- The exported PDF could add a hyphen to a long link, which breaks it. The test only asked if the link was "in" the text, so it still passed.

## Where I disagreed with the AI

Claude suggested checking only emails and companies, to save time. I chose to check names, schools and phone numbers too, because those are the first things a person looks at when deciding if they can trust the app.
