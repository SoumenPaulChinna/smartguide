# Contributing

## Workflow

1. `git pull` before you start.
2. Create a branch for your work: `git checkout -b feature/quiz-timer`.
3. Keep commits small, one change each, with a clear message in the imperative:
   `Add quiz timer`, `Fix login error message on Safari`.
4. Before pushing, run `npm run typecheck` and `npm test` from the project root.
5. Push and open a pull request. CI runs the same checks. Your partner reviews and merges.

## Adding a feature

- **Server:** add `server/src/routes/<feature>.ts` exporting an Express `Router` as default. It is mounted under `/api` automatically. Put models in `server/src/models/`. Validate input with Zod and wrap async handlers with `wrap()`.
- **Client:** add `client/src/features/<feature>/` with a `routes.tsx` that exports `[{ path, element, protected: true }]`. It is picked up automatically.
- Add a test in `server/test/` for any logic that does not need the database.

## Rules

- Never commit `.env`, keys, passwords or `node_modules`.
- Use your own GitHub account and email (`git config user.email`) so contributions are credited correctly.
- Shared files (`app.ts`, `App.tsx`, `styles.css`, `api.ts`) change rarely; tell your partner before editing them.
