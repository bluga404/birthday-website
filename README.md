# Birthday keepsake

A small private birthday website for December 7, 2026. The public React/Vite shell lives at `https://little-chapters-2026.pages.dev/` for the recipient, contributors, and owner. A Cloudflare Worker protects the photo story, wish book, and reply. D1 stores text and moderation state; KV stores the 15 portraits. See [PRD.md](PRD.md) for the product decisions and [ASSETS.md](ASSETS.md) for the exact asset handoff.

## Local setup

1. Use Node 26 (`nvm use`) and run `npm ci`.
2. Copy `.dev.vars.example` to `.dev.vars` and replace the sample values with local test values. This file is ignored.
3. Run `npm run db:migrate:local`.
4. Run `npm run dev`. Vite serves the website at `http://127.0.0.1:5173/`; Wrangler serves the API at `http://127.0.0.1:8787`.
5. Open `#/owner` for moderation, `#/preview` for an owner-only preview of the birthday site, or `#/contribute?token=YOUR_INVITE_TOKEN` for the separate contributor page. The recipient route is the site root.

The API enforces the actual 2026 WIB cutoff and reveal. Automated tests inject boundary times to rehearse behavior before the date arrives. A page refresh clears the browser's in-memory access token, while changing tabs keeps it.

Protected photo responses use `Cache-Control: private, no-store`. Once access is allowed, the three opening portraits begin loading in parallel with the story response. During one unlocked visit, the frontend keeps fetched photos in memory and preloads nearby monthly slides; locking or refreshing clears that in-memory cache. This avoids repeat downloads while moving through the slider without storing private portraits in the persistent browser cache.

## Prepare and upload private content

Write your one private tap-to-open letter and the scripture quote in the ignored `private/content.json`. They reach the recipient site only when complete and uploaded; see [ASSETS.md](ASSETS.md). Keep personal writing out of the tracked `content.example.json`.

Create the ignored `private/photos/` and `private/content.json` described in [ASSETS.md](ASSETS.md). The public [content.example.json](content.example.json) contains only sample wording. Run `npm run upload:content` when all 15 photos are ready; it validates them before uploading. Use `npm run upload:content -- --partial` to send the private writing and any available photos sooner. Both commands can be repeated to replace content. `npm run export:backup` writes a private D1 export and copies the source photos and content to the ignored `backups/` folder; move a copy to secure offline storage.

## Production secrets

Run `npm run prepare:secrets` once. It creates an ignored `private/secrets.json` with random owner, invitation, and session secrets. Open that file locally and fill in her personal `RECIPIENT_PASSPHRASE` (at least eight characters). **Never commit or share this file.** Its structure is:

```json
{
  "RECIPIENT_PASSPHRASE": "your personal phrase for her",
  "OWNER_PASSPHRASE": "a different long random phrase",
  "INVITE_TOKEN": "a long random link token",
  "SESSION_SECRET": "at least 32 random bytes encoded as text"
}
```

Run `npm run deploy:secrets` to validate and upload the values as Cloudflare Worker secrets. Run `npm run prepare:links` to write the exact recipient, contributor, owner review, and owner preview URLs to the ignored `private/links.txt`. Give contributors only their shared wish link. The recipient URL is `https://little-chapters-2026.pages.dev/` and has no token. The owner preview requires your owner passphrase, displays any missing photos as placeholders, and keeps her actual birthday entrance locked until midnight.

## Deployment order

Cloudflare Pages Direct Upload serves every site route. The Worker, D1, and KV stay on Cloudflare. The code repository is currently public; changing the site URL does not make source code private. Private material stays out of the repository and static bundle. The Worker keeps the private story unavailable until the exact midnight reveal **and** the headline, note, and all 15 photos are ready.

1. Run `npm run test`, `npm run lint`, `npm run build`, and `npm run check:worker`.
2. Upload Worker secrets with `npm run deploy:secrets`, then run `npm run deploy:api`.
3. Merge reviewed source changes into `main`, then run `npm run publish:cloudflare` to build and upload the single site to Cloudflare Pages. Check the recipient, contributor, and owner entries on phone and desktop.
4. Run `npm run prepare:links` and share only the Cloudflare Pages contributor link with invitees before **22:00 WIB December 6**. Give her only the recipient root link near midnight.
5. Put the final 15 photos and copy in `private/`, run `npm run upload:content`, and check `#/owner` for content readiness. Run `npm run export:backup` and keep a copy off the public repository.
6. Review remaining pending wishes before giving her the passphrase at **23:00 WIB** and site link around **23:50 WIB**. Verify the midnight reveal on a phone.

Previously shared GitHub Pages links use a compatibility redirect at `https://bluga404.github.io/birthday-website/`. It preserves the hash route and invitation token, then opens the Cloudflare Pages site. If the redirect needs republishing, run `npm run publish:legacy-redirect`. The Worker temporarily accepts the old GitHub origin for already loaded browser tabs; new links and deployments use Cloudflare Pages.

The Worker checks the exact boundary instants: wish submission closes at `2026-12-06T15:00:00Z`, and the private story opens at `2026-12-06T17:00:00Z`. A daily cron removes pending and rejected wishes starting 30 days after the birthday; approved wishes remain in the keepsake.

## Checks and recovery

`npm run test` runs UI and isolated Worker integration tests. `npm run check:worker` validates the Worker bundle without deploying. Keep private backups because free services have no perpetual availability guarantee. If the Worker or storage is unavailable, the frontend shows a retry state and never serves protected data from its public files.
