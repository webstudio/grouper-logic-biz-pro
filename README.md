# Grouper Logic Biz Pro

Business app for the Grouper Logic / WebStudio companies: quotations, proposals, invoices, accounts, clients, jobs and team, and the field reports (monthly inspection, site inspection, service, water tank cleaning, after completion, disinfection, delivery orders, completion certificates).

## What is in this repository

| Folder | What it is |
|---|---|
| `server/` | The MongoDB server version (Node.js + Express). `public/index.html` is the office web app, `public/team/` is the team and customer phone app (PWA). See `server/README.md` for setup and hosting. |
| `server-tools/` | `build_public.py` puts the office app and the sync scripts together into `server/public/index.html`. `test/` holds the test server (in-memory database) used for testing. |
| `office-src/` | Source of the office web app: the base file `v21_before_acct.html`, the module scripts (`*.js`), fonts, and `build.py` that joins them into one HTML file. |
| `desktop/` | Windows desktop app (Electron): `app/` source, `nsis/installer.nsi` installer script, `tools/` icon helpers. The built app and `.exe` installers are not kept here. |
| `android/` | "Biz Pro Team" Android app: opens the server's team app and adds WhatsApp/email PDF sending, saving to Downloads, camera photos and printing. Built automatically by GitHub Actions (`.github/workflows/android-apk.yml`); the APK appears on the Releases page. |
| `demo/` | Builder for the in-browser live demo (server and database run inside the browser). |

## Building

The build scripts were written for a fixed folder layout (`/home/claude/...`); adjust the paths at the top of each script for your machine.

1. Office app: `python3 office-src/build.py` → single-file office app.
2. Server bundle: `python3 server-tools/build_public.py` → `server/public/index.html`.
3. Run the server: `cd server && npm install && cp .env.example .env` (fill in `MONGODB_URI` and `JWT_SECRET`) and `npm start`.
4. Desktop: copy the office app to `desktop/app/web/index.html`, build with Electron, then make the installer with NSIS (`makensis desktop/nsis/installer.nsi`).

Never commit a real `.env` file.
