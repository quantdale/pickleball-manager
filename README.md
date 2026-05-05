# PaddleSession

Mobile-first pickleball session manager built with Vite + React + TypeScript.

## Local development

```bash
npm install
npm run dev
```

## Deployment (Vercel)

This app is ready for static deployment on Vercel.

- Build command: `npm run build`
- Output directory: `dist`
- Framework preset: `vite`

### Environment variables

Optional for cloud sync:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

If both variables are present, the app enables Supabase sync mode.
If either variable is missing, the app automatically runs in local-only mode using browser local storage.

Do not commit local environment files such as `.env.local`.

### Vercel CLI deploy

```bash
npm install -g vercel
vercel
vercel --prod
```
