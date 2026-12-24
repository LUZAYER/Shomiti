# Somiti Hisab (সমিতি হিসাব)

Mobile-first Cooperative Society & Staff Welfare Management System built with **React + TypeScript + Vite + Tailwind CSS + Supabase + PWA**, ready for **Vercel** deployment and **Capacitor Android APK** packaging.

## Live Supabase Backend

Connected to project **`staff-kollan-shomiti`** (`hfqabgvbvidkmybixkht`).
All Somiti Hisab tables use the `sh_` prefix with Row Level Security (`RLS`) enabled on all 27 tables.

Required environment variables (set in `.env` locally and in **Vercel → Project Settings → Environment Variables**):

```env
VITE_SUPABASE_URL=https://hfqabgvbvidkmybixkht.supabase.co
VITE_SUPABASE_ANON_KEY=sb_publishable_2SvS5UVg-Bvgp7HGv9Va8g_d3eBIoka
```

## Local Development

```bash
npm install
npm run dev
```

## Tests & Production Build

```bash
npm test
npm run typecheck
npm run build
```

## Vercel Deployment

1. Push this repository to GitHub.
2. Import the repository in [Vercel](https://vercel.com).
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Environment Variables.
4. Deploy — `vercel.json` is already configured for SPA routing and security headers.

## Android APK (Capacitor)

```bash
npm run build
npm install @capacitor/android
npx cap add android
npx cap sync android
npx cap open android
```

In Android Studio, select **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
