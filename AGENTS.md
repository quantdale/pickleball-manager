# PaddleSession — Agent Instructions

This is the canonical repository-level contract for agents working on `quantdale/pickleball-manager`.

## Product identity

PaddleSession is a mobile-first React/TypeScript pickleball session manager built with Vite. The current persistence boundary supports browser-local storage by default and optional Supabase synchronization only when both `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are configured.

Do not assume cloud sync is always available, authenticated, or production-valid. The local-only path is a supported operating mode, not a degraded test-only fallback.

## Required reading

1. `README.md` for setup, validation, deployment, and environment behavior.
2. `.agent/STATE.md` and `.agent/PLANNER_HANDOFF.md`.
3. `.agent/EXECUTION_PROMPT.md` if present; reconcile it against current `main` before resuming.
4. `package.json`, persistence/repository code, tests, and Vercel/Supabase configuration for changes touching those surfaces.

## Canonical validation

From the repository root:

```bash
npm install
npm run typecheck
npm run lint
npm test
npm run build
```

Never claim a command passed unless it was actually run at the checkout being reported. Treat deployment and cloud-sync verification as separate from a local build/test pass.

## Data and configuration guardrails

- Preserve local-only operation unless a scoped product change explicitly removes it.
- Never commit `.env` files, tokens, service-role keys, database passwords, or other secrets.
- `VITE_*` variables are exposed to the client bundle; only public client configuration belongs there.
- Do not use privileged Supabase credentials in browser code.
- Changes to storage shape, sync/merge behavior, player/session/game data, statistics, payment rounding, or summaries should include migration/backward-compatibility reasoning and regression tests where applicable.

## Documentation discipline

Update living docs when setup, scripts, persistence behavior, environment variables, deployment, user-visible session/statistics behavior, or known limitations change. Historical commit messages are checkpoint evidence only.

Evidence precedence:

`current executable validation` > `current implementation/configuration` > `active agent state/prompt` > `living docs` > `historical records` > `assumptions`.

## Git safety

Inspect status and the final diff. Do not discard unrelated work, rewrite history, force-push, or deploy as an incidental side effect of a documentation/code task. Commit only intentional, validated changes and report unavailable cloud/deployment validation explicitly.

## Cross-project UX, DX, and AX principles

Cut taglines, helper text and secondary labels. If a screen needs them to make sense, fix the layout.

Make the best decision that will elevate all three: the user experience (UX), developer experience (DX), and agent experience (AX) always, without breaking anything.
