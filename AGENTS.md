# PaddleSession — Agent Instructions

Canonical guide for coding agents working on `quantdale/pickleball-manager`.

## Product Identity

PaddleSession is a mobile-first React/TypeScript/Vite pickleball session manager designed for fast, effortless use courtside. Local browser storage is a first-class operating mode; Supabase sync is optional and active only when both `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are configured.

## Development Philosophy: Product First, Engineering Second

1. **Vision over prescription** — Deeply understand the courtside user outcome and exercise independent judgment rather than mechanically executing checklists.
2. **Creative autonomy** — Think ambitiously, explore unconventional layouts and flows, and make bold creative and implementation decisions without waiting for routine approval.
3. **Exceptional design** — Reject generic, cookie-cutter, vibe-coded UI. Research outstanding real-world references, build a distinctive visual identity for PaddleSession, and use original generated assets wherever they elevate the experience. Cut taglines, helper text, and secondary labels—if a screen needs them to make sense, fix the layout.
4. **Experience over metrics** — Judge success by how fast, clear, and enjoyable the product feels in real use, not by commit, test, component, or doc counts.
5. **Radical transformation** — Nothing in the current implementation is sacred. Freely rewrite, replace, simplify, or remove inadequate screens, state layers, or styles. Preserve valuable user outcomes, not legacy code.
6. **Product discovery before engineering hardening** — Build, experience, critique, and refine the actual product rapidly. During isolated creative exploration, skip exhaustive planning docs, premature regression suites, and heavy ceremony. Once an exceptional product direction is established, harden and qualify it without diluting its identity.
7. **Deep independent thinking** — Be relentlessly self-critical. Challenge your own design choices; never settle for technically working but aesthetically mediocre results.
8. **Efficient autonomy** — Use available tools, reference libraries, image generators, skills, and subagents opportunistically. Parallelize independent work and keep durable context lightweight.
9. **Quality over quota conservation** — Do not compromise meaningful product quality to conserve available subscription usage.

*Scope judgment:* Apply bold transformation when building or reimagining product experiences; keep routine bug fixes focused and proportionate. Elevate UX, DX, and AX together without breaking user data.

## Exploration vs. Production Hardening

- **Product discovery (isolated branches/worktrees):** Move fast, prototype directly, iterate visually, and rethink architecture freely. Keep only lightweight notes needed to prevent context rot.
- **Production integration & hardening:** Before merging to `main` or shipping, run full validation, verify backward-compatible storage/migration and payment-rounding behavior, and confirm no regressions.

## Essential Safeguards

- **Local-only mode:** Preserve offline/local-only operation as a supported mode, not a degraded fallback. Never assume cloud sync is configured or authenticated.
- **Secrets & client boundary:** Never commit `.env` files, tokens, service-role keys, or database passwords. `VITE_*` variables are exposed to the client bundle—only public client config belongs there; never use privileged Supabase credentials in browser code.
- **Data integrity:** When productionizing changes to storage shape, sync/merge behavior, player/session/game data, statistics, or payment rounding, include migration/backward-compatibility handling and regression tests.
- **Truthful validation & Git safety:** Never claim a command passed unless actually run on the reported checkout. Report unavailable cloud/deployment checks explicitly. Do not discard unrelated work, rewrite shared history, force-push, or deploy incidentally.

## Validation Commands

```bash
npm install
npm run typecheck
npm run lint
npm test
npm run build
```

Evidence precedence when sources disagree: `current executable validation` > `current implementation/config` > `active agent state` > `living docs` > `historical records`.

## Key References

- `README.md` — setup, environment variables, and deployment behavior.
- `.agent/STATE.md`, `.agent/PLANNER_HANDOFF.md`, `.agent/EXECUTION_PROMPT.md` (if present) — reconcile against current `main` before resuming prior work.
