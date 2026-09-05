# PaddleSession

Mobile-first pickleball session manager built with Vite, React, and TypeScript. It supports local browser persistence and can optionally enable Supabase-backed sync when both public Supabase environment variables are configured.

## Local development

```bash
npm install
npm run dev
```

## Quality and build commands

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

- `typecheck` runs the TypeScript project build/type check.
- `lint` runs ESLint over the repository.
- `test` runs the Vitest suite once.
- `build` runs TypeScript validation and emits the Vite production bundle to `dist/`.

Run the commands relevant to a change before claiming it is validated; documentation does not substitute for a fresh test/build result.

## Deployment (Vercel)

The app is configured for static deployment on Vercel.

- Build command: `npm run build`
- Output directory: `dist`
- Framework preset: `vite`

### Environment variables

Optional for cloud sync:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

If both variables are present, the app enables Supabase sync mode. If either variable is missing, the app automatically runs in local-only mode using browser local storage.

These `VITE_*` values are client-exposed configuration, not server secrets; do not place privileged Supabase service-role credentials or unrelated secrets in frontend environment variables. Do not commit local environment files such as `.env.local`.

### Vercel CLI deploy

```bash
npm install -g vercel
vercel
vercel --prod
```

Deployment is an explicit action. Building successfully does not by itself prove that a production deployment completed or that cloud-sync credentials are valid.

## Agent guidance

Coding agents should read `AGENTS.md`, `.agent/STATE.md`, and `.agent/PLANNER_HANDOFF.md` before substantial work. Preserve the local-only fallback when changing persistence unless a deliberate product decision says otherwise.
