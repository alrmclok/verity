# v0.3.1 patch (on top of v0.3)

Bug: the profile photo was not in the backup file, because `lib/backup.ts` only exported chats, messages and memories.

Replaced files: `lib/backup.ts` (now `version: 2`, adds `settings` with `avatar` and `profileName`), `lib/importBackup.ts`
(Replace no longer wipes learn mode and backup-reminder settings), `docs/ARCHITECTURE.md`, `docs/HANDOFF-v0.4.md`, `package.json` (version).

Checked against your real files: the importer matches the real backup shape, `checkRate("title:<ip>")` works with your
`lib/ratelimit.ts` (it just uses the string as the key, with the same 12 per minute limit), and `/api/title` does not depend on `geminiJson.ts`.
Old v0.2/v0.3 backup files (no `settings`) still import; they just have no photo.
Export a fresh backup after upgrading so it includes your photo.
