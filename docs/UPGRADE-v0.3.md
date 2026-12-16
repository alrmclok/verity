# Upgrading from v0.2 to v0.3

1. Copy the zip contents over your project. **Replaced files** (compare first if you edited them):
   `config/app.ts`, `lib/stream.ts`, `components/ChatView.tsx`, `components/Sidebar.tsx`, `components/AppShell.tsx`,
   `app/layout.tsx`, `app/globals.css`, `app/settings/page.tsx`, `package.json` (version only), `README.md`, `docs/ARCHITECTURE.md`.
   **New files**: `app/api/title/route.ts`, `lib/{titles,toast,theme,avatar,importBackup}.ts`,
   `components/{ToastHost,Shortcuts,ThemeSwitch,UserAvatar}.tsx`, `components/settings/{ProfileSection,AppearanceSection,DataSection}.tsx`.
2. No new packages and no Dexie migration.
3. `lib/stream.ts` now imports `lib/toast.ts` and `lib/titles.ts` (both included).
4. `components/settings/DataSection.tsx` imports `exportBackup` from `@/lib/backup`, the same function the sidebar uses.
5. **Check `lib/backup.ts`** (I had not seen it): the export must include the `settings` table so the photo is backed up, and the import in `lib/importBackup.ts` expects arrays named `chats`, `messages`, `memories`, `settings` (top level, or under `data` / `tables`). If yours differs, change `parseBackupFile`.
6. Try it: `/settings` > upload a big phone photo and open a chat; switch Light / Dark / System; send a first message and watch the title change after the reply; Ctrl+K search; Pin from the chat's menu; export, then Import > Merge.
