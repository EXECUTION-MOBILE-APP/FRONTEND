# Tesco Execution — Mobile App

React Native (Expo) Android app that works as an extension of the existing **Tesco Execution Portal**. It connects to the **live backend** (`https://backend-kygc.onrender.com`) and reuses the same JWT auth, roles and data — no separate database.

## Run it

```bash
cd "F:\Execution Mobile app\Frontend"
npm install
npx expo start
```

Then press **a** to open the Android emulator, or scan the QR code with **Expo Go** on an Android phone (same Wi‑Fi). To build an installable APK later: `npx expo run:android` or EAS Build.

> The API URL lives in `app.json → expo.extra.apiUrl`. Change it there if the backend moves.

## What works now (Phase 1)

- **Login** with role (Execution Head / Execution Team) — same credentials as the web portal.
- **Dashboard** — role-aware stats, pending updates (head), your active sites (member).
- **My Projects** — search + status filter; members see only their assigned projects.
- **Project Details** — overview, progress, details, tasks, recent daily updates; head can change status.
- **Notifications** — live in-app feed, mark read / mark all read, deep-link to a project.
- **Profile & Settings** — account info, app version, logout.
- Session persists (AsyncStorage), 401 auto-logout, pull-to-refresh, loading/error/empty states.

## Coming next (planned)

- Daily Update submit (work-activity chips, multi-photo + PDF upload, date-wise history).
- My Tasks (assign/reassign for head, update progress for members).
- Material Requirements (categories, status, BOQ upload/view).
- Project History timeline.
- Push notifications (Expo) — needs a small backend addition to store device tokens.

## Structure

```
Frontend/
  App.js, index.js, app.json, babel.config.js, package.json
  src/
    api/        client.js (fetch + token + upload), endpoints.js (all API calls)
    auth/       AuthContext.js (login / session / logout)
    navigation/ RootNavigator.js (auth gate → bottom tabs → detail stack)
    screens/    Login, Dashboard, Projects, ProjectDetail, Notifications, Profile
    components/  ui.js (Button, Card, Badge, ProgressBar, Loader, …)
    theme.js, constants.js, hooks.js
```
