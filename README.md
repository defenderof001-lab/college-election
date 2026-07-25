# BOLT Election App

This repository is a single-device college election app (Expo React Native + web). UI labels for "Parties" have been renamed to "Cabinets".

## Quick start (development)

Prerequisites:
- Node 18+ / npm
- Expo CLI (`npm install -g expo-cli`) or use `npx expo`
- A Supabase project (for the demo the client uses anon API keys)

1. Install

```bash
npm install
```

2. Add environment variables (create a `.env` file at project root)

```
EXPO_PUBLIC_SUPABASE_URL=https://<your-project>.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<your-anon-key>
```

3. Seed a development admin account (optional) — the repo includes `scripts/seed-admin.js` which upserts a dev admin row using the same salted SHA-256 hashing used by the app. Example (PowerShell):

```powershell
$env:EXPO_PUBLIC_SUPABASE_URL="https://<your-project>.supabase.co"
$env:EXPO_PUBLIC_SUPABASE_ANON_KEY="<your-anon-key>"
node scripts/seed-admin.js
```

Default dev test credentials inserted by the script:
- Level 1 (13-digit PIN): `1234567890123`
- Level 2 (6-digit PIN): `654321`
- Level 3 (11-char master password): `M@sterPwd11`

4. Run locally (Expo)

```bash
npm run dev
# or
npx expo start
```

Open the web preview at the provided URL (e.g. `http://localhost:8081`) and go to `/admin-login` or `/voting` as needed.


## Making the project production-ready (web)

High-level checklist to prepare for online deployment and app conversion:

- Audit and secure your Supabase keys. NEVER commit service_role keys. Use the anon key only for client-side operations with the RLS policies in place.
- Replace the demo hashing (SHA-256) with a stronger server-side hashing solution for production authentication flows.
- Add proper image storage (Supabase Storage or CDN) instead of base64 data URIs for uploaded icons.
- Add tests and verify all pages (setup, voting, admin) in modern browsers and mobile browsers.


## Deploy web to Vercel

1. Push the repository to GitHub:

```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin git@github.com:<your-org>/<your-repo>.git
git push -u origin main
```

2. Create a new project on Vercel and import the GitHub repository.
3. In Vercel project settings, set the following environment variables (Production and Preview):

- `EXPO_PUBLIC_SUPABASE_URL`
- `EXPO_PUBLIC_SUPABASE_ANON_KEY`

4. Set the Build Command to:

```
npm run build:web
```

5. Set the Output Directory to `web-build` (Expo's web export output).
6. Deploy; Vercel will build and publish the static site.


## Convert web to APK (WebIntoApp / wrapper)

You can convert the deployed web site into a simple Android APK using a web-to-app service (e.g. WebIntoApp or PWABuilder). General steps:

1. Ensure the public site is live (Vercel URL).
2. Go to WebIntoApp (or PWABuilder), provide your website URL, app name, and icons.
3. Configure Android settings (package name, target SDK) and generate an APK.
4. Test the APK on device (sideload) and then create a Play Store listing to publish. You will need a Google Play Developer account and to follow Play Store policies.

Notes:
- Using a native wrapper may require handling offline behavior, deep links, and push notifications separately.
- For a higher-quality native app, consider porting to a true native app (Expo EAS build with React Native) rather than a web wrapper.


## Current changes made

- All UI labels previously showing "Parties"/"Party" have been updated to "Cabinets"/"Cabinet" where visible to users.
- The voting beep sound was extended to 5 seconds on web with a smooth fade; a safe native fallback is included.
- A seeding script `scripts/seed-admin.js` was added to create a dev admin row in Supabase.


## Next recommended steps I can help with

- Run an end-to-end test of the voting flow in your local environment and fix any issues.
- Create a GitHub repository and push the project (I can do this if you provide credentials or allow me to create a remote).
- Configure a Vercel deployment and set environment variables for CI/CD.
- Convert to an APK and help prepare Play Store metadata.

If you want, tell me which of the next steps to perform now and I'll proceed.
