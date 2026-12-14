# CLAUDE.md

Read and follow [AGENTS.md](AGENTS.md) as the canonical guide for this repository (`quantdale/pickleball-manager`), including the **Product First, Engineering Second** philosophy, exploration vs. hardening workflow, and data/security safeguards.

## Quick Commands

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## Key Reminders

- Local-only storage is a first-class mode; Supabase sync is optional (`VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY`).
- Never commit secrets or put privileged Supabase keys in `VITE_*` client variables.
