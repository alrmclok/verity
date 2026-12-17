# Upgrade v0.3.5 to v1.0

No `package.json` change, no new env variables, no Dexie migration.

## 1. Copy the files
Unzip over your project (same folder layout). **Changed** (replaced):
`config/app.ts`, `lib/db.ts`, `lib/stream.ts`, `lib/vault.ts`, `lib/backup.ts`, `lib/importBackup.ts`,
`components/ReplyBody.tsx`, `components/AppShell.tsx`, `components/settings/SettingsView.tsx`,
`app/layout.tsx`, `next.config.ts`, `README.md`, `docs/ARCHITECTURE.md`.

**New**: `lib/relevance.ts`, `lib/chatPath.ts`, `lib/exportChat.ts`, `lib/pwa.ts`,
`components/ReplyExtras.tsx`, `components/ExportChatButton.tsx`, `components/InstallPrompt.tsx`, `components/PwaRegister.tsx`,
`app/manifest.ts`, `app/sw.js/route.ts`, `public/icons/*`, `docs/UPGRADE-v1.0.md`, `docs/HANDOFF-v1.1.md`.

If you changed `next.config.ts`, `app/layout.tsx` or `config/app.ts` yourself since the files you sent, merge by hand instead of overwriting.
You can delete `docs/HANDOFF-v0.4.md`.

## 2. Test locally
```bash
npm run build && npm start
```
- Chat a bit, then tap **Regenerate** under the newest reply. Turn off the network and try again: the old reply must come back.
- Save a memory like "Likes spicy ramen" (Settings), then ask about ramen: the reply should say **remembered: 1 fact**.
- Press the download button (header on phones, top right on desktop): a `.md` file downloads.
- DevTools > Application: Manifest has no errors, Service Workers shows `/sw.js` running, Chrome offers Install.
- Offline: reload the app, you should see the "You are offline" page, not a browser error.
- Import an old backup (version 1 or 2): it should import. A new export says `"version": 3`.

## 3. Deploy
Push, let Vercel build. Every deploy gets a new worker version. Open tabs show "Verity Chat was updated. Reload".

## If something goes wrong
- Stuck on an old version: DevTools > Application > Service Workers > Unregister, then hard reload.
- Remove the PWA completely: delete `<PwaRegister />` from `app/layout.tsx`. Existing installs then simply stop updating the worker; unregister it as above.
- Chip never shows: only facts that **match** the topic count, and "about" facts never show it. Check `VAULT` in `config/app.ts`.
