@AGENTS.md

# Project rules

- Follow the approved design doc in `docs/` for the feature you are working on.
- Do one small task at a time, then stop.
- Do not add a dependency without asking first.
- Never read or print `.env.local`.
- Never log CV text.
- Only fake CVs may be in this repo.
- Before saying a task is done, run `npm run lint`,
  `npx next typegen && npx tsc --noEmit` and `npm test`.
