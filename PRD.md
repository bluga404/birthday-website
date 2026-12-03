# Birthday Website Product Requirements Document

- **Status:** In implementation
- **Last updated:** December 2, 2026
- **Target reveal:** December 7, 2026 at 00:00 Asia/Jakarta (WIB)
- **Project:** `birthday-website`

## 1. Product vision and success criteria

Create a private digital birthday gift that makes the recipient feel seen, celebrated, and loved. The experience should lead with personal photos and a short note, tell the story of 2026 through monthly memories, and then show approved wishes from people close to her. It should feel intimate and calm on a phone, without the visual weight or language of a generic promotional page.

The launch succeeds when she can open the link shortly before midnight, watch a reliable countdown, enter the passphrase she has been given, and see the complete private experience at 00:00 WIB. Contributors must be able to submit wishes before the deadline, and the owner must be able to approve them. The site should remain available as a private 2026 keepsake without a planned end date. Because every service must stay on a free tier, indefinite availability is a maintenance goal rather than an uptime guarantee; retain an offline backup.

### Constraints and non-goals

- Target **$0 ongoing cost**. Keep the default GitHub Pages address for contributors and owner access; use a free neutral Cloudflare Pages address for the recipient and the same Cloudflare account for the private backend.
- Keep the scope realistic for one developer before December 7.
- No contributor accounts, contributor photo uploads, public gallery, public feedback, ratings, paid domain, yearly countdown reset, or large content-management system.
- Do not put real photos, private writing, wishes, feedback, passwords, or backend secrets in either static bundle or the public repository.
- The initial MERN preference is superseded by the agreed React plus Cloudflare architecture.

### MVP and later delivery

The **midnight MVP** includes the server-enforced reveal, separate recipient and owner credentials, countdown, three-photo opening with the owner's note, twelve monthly photos with optional captions, contributor submissions, manual wish approval, and display of approved wishes. The private three-part reply is specified below and should ship for the reveal if the launch-critical work is stable. If time is tight, it is the first feature to move after December 7; it must not delay the birthday experience.

## 2. Users, roles, and access

| Role                | Can do                                                                                                                       | Cannot do                                                                                 |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Recipient           | Enter her passphrase, view the full site after the reveal, submit and edit her private three-part reply                      | Open protected content before midnight, approve wishes, delete her reply in the interface |
| Owner               | Sign in with a separate credential, review and approve or reject wishes, view the full site after the reveal, read her reply | Edit contributors' wording or edit her reply                                              |
| Invited contributor | Use one shared invitation link to submit one text wish before the cutoff                                                     | View the private site, other wishes, photos, or feedback                                  |
| Uninvited visitor   | See only the public entry shell and countdown                                                                                | Read protected content or submit a wish without the invitation secret                     |

The shared contributor link does not verify identity. A display name is what the sender chooses to be called, not a verified name. “One wish per person” is an instruction and a moderation rule; it cannot be reliably enforced without individual accounts.

## 3. Experience and functional requirements

### Timeline and reveal

- The contributor form closes at **22:00 on December 6, 2026 WIB**. The API, not the browser clock, rejects later submissions.
- The owner gives the recipient her passphrase at **23:00 WIB** and sends the site link at about **23:50 WIB**.
- Before midnight, the entry screen shows a countdown and hints that her passphrase is the date they became a couple in `DD/MM/YYYY` format. The client accepts the slashed date and sends the stored eight-digit form. Successful authentication still does not release private text or photos early.
- At **00:00 on December 7, 2026 WIB**, an open page checks the server and reveals the experience without requiring her to refresh. The canonical UTC reveal instant is **2026-12-06T17:00:00Z**; the submission cutoff is **2026-12-06T15:00:00Z**.
- After the reveal, the countdown is replaced by the birthday opening. It never becomes negative or resets for 2027.
- Refreshing the page clears her access and requires the passphrase again. Switching to another browser tab and back does not. The owner's private page follows the same session approach.
- Before midnight, the owner may use a separate owner-only preview to inspect the birthday layout with the actual content uploaded so far. Missing monthly photos appear as placeholders and the reply form is read only. This does not change the recipient's reveal time.

### Birthday content and order

1. **Opening:** A restrained composition of three portrait photos: two of her and one of the couple, with a short note written by the owner. No solo photo of the owner.
2. **Monthly memories:** A manually controlled slider with one portrait photo for every month from January through December 2026. Each slide shows its month and caption. Long multi-paragraph captions use separate manually controlled text pages so the photo remains in place and the text stays proportionate. The December portrait has been supplied and optimized as WebP.
3. **Scripture quote:** An italic blockquote with the owner-supplied wording of Matius 13:18–23 appears immediately after the 2026 photo journey. Its reference and text are stored privately, like the letter.
4. **Your letter:** One tap-to-open personal letter follows the monthly photos. The owner writes its title and body in the ignored private content file. The owner preview shows a sample until the letter is complete; the recipient sees only the completed, privately stored letter. A missing letter does not block the rest of the reveal.
5. **Wishes:** A manually controlled slider shows one approved wish at a time, with the sender's chosen display name and full original text. Cards grow to fit messages of different lengths.
6. **Private reply:** An optional-to-launch section available after she has seen the gift. It contains three required, warmly phrased fields: her thoughts about the website, her hopes or wishes for next year, and a dream or gift she would love next year. She may edit submitted answers. There is no rating scale or Delete button in her interface.

The owner has supplied all 15 portraits, the opening note, monthly captions, personal letter, and scripture wording. Private content must be uploaded before the reveal. Development uses portrait image placeholders and clearly marked placeholder copy where material is missing. Placeholders must be removed from the launch experience.

### Contributor and moderation flow

- One shared, hard-to-guess invitation link opens a simple English form with **display name** and **text wish** fields. Ordinary Unicode and emoji are allowed; contributor photos and rich HTML are not.
- The form asks each person for one wish. A successful submission is stored as **pending** and receives a confirmation; it is never displayed automatically.
- A small owner-only page lists pending, approved, and rejected wishes. The owner may approve or reject, but not change the sender's wording. A corrected wish can be submitted again before the cutoff, with the old one rejected.
- Approved wishes stay in the keepsake indefinitely. Rejected and still-pending wishes are removed 30 days after December 7, 2026, with cleanup due **January 6, 2027 WIB**.
- If the shared link spreads, the owner can rotate its secret. This invalidates the old link for everyone who received it.

### Private reply

- Only the recipient can create or update the response. The owner and recipient can read it. Contributors cannot access it.
- Each of the three fields is required at save time; within each outline she can write anything she wants.
- The form is an invitation at the end of the experience, not a modal or an immediate post-login demand. She can return to it later.
- If launch time becomes tight, this is the first feature to ship after the midnight reveal. The secure reveal, opening, monthly slider, and approved wishes remain launch requirements.

## 4. Visual and interaction direction

Use a minimalist, romantic design with generous whitespace and clear hierarchy. The interface language is English; contributors may write wishes in any language. Use the supplied palette: `#ffc6c6`, `#ffecdf`, `#fffdf6`, `#e5f9f5`, and `#cfefff`, plus deep warm brown such as `#3d3030` for text and controls. Cream should be the main background; blush and peach carry most accents; mint and blue should be used sparingly.

The opening photos should form a subtle, staggered grid on wider screens and a clean portrait layout on phones. Hero and monthly portraits use slim cream album-print mats and soft shadows; month changes use a brief fade and slight lift. The monthly slider should support touch swipes, visible previous/next controls, keyboard use, month labels, and optional captions. Long multi-paragraph captions should paginate at paragraph breaks with their own controls and page indicator; changing text pages must not change the month. Neither slider should autoplay. The scripture should appear as an italic quote with a clear reference and generous line spacing. The letter should resemble a folded envelope that opens on tap into readable, naturally sized stationery. The wish slider should show one complete message at a time with previous/next buttons, swipe and keyboard support, and a position counter; it must not autoplay or clip long messages. Animations should be restrained, with reduced-motion support. Keep controls, focus states, and body text legible against the light palette.

## 5. Architecture and deployment model

- **Frontend:** React with Vite, built as static files and published from the `gh-pages` branch to GitHub Pages at `https://bluga404.github.io/birthday-website/` for contributors and owner access. The same source builds with `/` as its base path and deploys by Direct Upload to `https://little-chapters-2026.pages.dev/` for the recipient. The neutral address removes the GitHub username from the shared link, but the repository and browser-delivered code remain public. Use hash-based client navigation so direct entry to contributor and owner views works. Local publish commands run checks and deploy both static copies because the account's billing lock prevents custom GitHub Actions jobs from starting.
- **Backend:** One Cloudflare Worker exposes the REST API, enforces the WIB deadlines and role checks, validates input, and serves protected photos.
- **Database:** Cloudflare D1 stores wishes, the recipient's reply, photo metadata, and private text content, including the letter and scripture quote.
- **Photo storage:** Cloudflare KV stores the 15 compressed real photos. The Worker serves them after owner authentication for private preview, or after recipient authentication and the reveal time. The current portraits use WebP to reduce transfer size. The browser may reuse photos in memory during an unlocked visit and preload nearby monthly slides, but protected responses remain uncached on disk. A documented local command uploads or replaces files; there is no image-upload UI in the MVP.
- **Secrets:** The separate recipient and owner credentials, invitation secret, and token-signing key are stored as Worker secrets. No secret appears in Vite environment variables shipped to browsers.
- **Client access:** The API returns a short-lived authorization token after a valid passphrase. Keep it in the live page's memory only, so refresh requires a new passphrase while switching tabs does not. The Worker verifies the token and applies the reveal time to recipient content requests; owner preview requires the owner role.

The free Cloudflare limits should be checked during provisioning and before uploading the photos. Optimize portraits to fit comfortably within available storage and mobile data budgets. Maintain a private offline export of messages, feedback, copy, and original photos; a free service cannot promise perpetual availability.

## 6. Data model

All timestamps are stored in UTC and shown or compared in the Asia/Jakarta timezone where the experience calls for local time. The browser has no direct D1 or KV access.

| Entity         | Fields and rules                                                                                                                                                                                                               |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `wishes`       | `id` primary key; `display_name`; `message`; `status` constrained to pending, approved, or rejected; `submitted_at`; nullable `reviewed_at`. No contributor account or verified-sender relationship.                           |
| `feedback`     | Singleton `id`; `website_thoughts`; `next_year_hopes`; `dream_or_gift_wish`; `created_at`; `updated_at`. All three response fields are nonempty when saved.                                                                    |
| `photos`       | `id`; `placement` (opening or monthly); `month` for monthly entries; `display_order`; `kv_object_key`; nullable `caption`; `alt_text`. Enforce three opening records and one record for each month through content validation. |
| `site_content` | `key`; `value`; `updated_at`. Stores the private opening note and one completed letter under `owner_letters` and the scripture reference and text under `verse_quote`.                                                         |

The `photos.kv_object_key` points to KV rather than a relational table. Credentials and the shared invitation secret are outside the database in Worker secrets. The cleanup process removes pending and rejected wishes after the agreed retention period without affecting approved wishes.

## 7. REST API contract

All protected endpoints return no private data without a valid role token. The production API must not accept a client-supplied time override. Initial implementation limits can be a 1–60-character display name and a 1–1,500-character wish after trimming; preserve Unicode and render it as plain text.

| Endpoint                      | Access                           | Result                                                                                                                                                       |
| ----------------------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `GET /api/status`             | Public                           | Server time, reveal instant, wish cutoff, and whether submissions are open. No private content.                                                              |
| `POST /api/auth`              | Passphrase                       | Accepts role and passphrase; returns a short-lived token and its expiry. Authentication may succeed before midnight, but content remains locked.             |
| `POST /api/wishes`            | Shared invitation secret         | Validates and stores a pending wish before 22:00 WIB; returns a submission confirmation.                                                                     |
| `GET /api/experience`         | Recipient or owner, after reveal | Returns private note, scripture quote, completed letter, photo metadata, and approved wishes in display order.                                               |
| `GET /api/admin/preview`      | Owner                            | Returns uploaded private copy, scripture quote, completed letter, photo metadata and availability, and approved wishes for a preview before or after reveal. |
| `GET /api/admin/readiness`    | Owner                            | Reports opening copy and photo readiness for the reveal, plus separate `lettersReady` and `verseReady` flags.                                                |
| `GET /api/photos/:id`         | Owner, or recipient after reveal | Streams a private photo with a correct media type and no public-cache permission.                                                                            |
| `GET /api/admin/wishes`       | Owner                            | Lists wishes by status for review.                                                                                                                           |
| `PATCH /api/admin/wishes/:id` | Owner                            | Changes status to approved or rejected; does not edit message text.                                                                                          |
| `GET /api/feedback`           | Recipient or owner               | Returns the private three-part response, if saved.                                                                                                           |
| `PUT /api/feedback`           | Recipient                        | Creates or replaces her three required answers; updates the saved timestamp.                                                                                 |

Use consistent responses for missing credentials, insufficient role, content locked before midnight, submissions closed after the cutoff, invalid input, rate limits, and temporary backend failure. Do not reveal protected data in error bodies. The owner may moderate and preview before midnight; the recipient's experience and photos remain gated until the reveal.

## 8. Security, privacy, and edge cases

- Check the reveal and submission cutoff in the Worker on every relevant request. Use server time to anchor the visible countdown; a changed device clock must not unlock content.
- Rate-limit passphrase attempts and wish submissions. Keep the owner passphrase, invitation secret, and session key strong and distinct. The recipient's date-only passphrase is easier to guess if the date is known; the rate limit reduces automated attempts but does not make that date a strong secret. Rotate secrets if exposed.
- Restrict cross-origin API access to the GitHub Pages and recipient Cloudflare Pages origins. Treat contributor names and messages as untrusted plain text; never render them as raw HTML or turn submitted URLs into active links.
- Do not expose photo object keys as publicly retrievable KV URLs. Prevent public caching of protected API and image responses. Keep tokens out of persistent browser storage and logs.
- Avoid collecting contributor email addresses or adding analytics to the MVP. Explain on the wish form that only the couple will see approved submissions.
- Provide clear states for empty approved wishes, a missing photo, an expired access token, a leaked or invalid invitation link, an unavailable backend, and a countdown reaching zero while the page remains open. A backend outage must show a retry state, not an unprotected local fallback.
- Keep an offline backup and a documented recovery path for free-tier interruption or provider changes.

## 9. Repository layout and developer workflow

```text
src/
  app/                 React entry and navigation
  features/
    reveal/            passphrase and countdown
    memories/          opening photos and monthly slider
    letters/           tap-to-open private letter
    verse/             italic scripture quote
    wishes/            cards and contributor form
    feedback/          recipient reply
    admin/             owner moderation
  lib/                 API client, types, time utilities
  styles/
worker/
  src/                 API routes, authorization, validation, storage
  migrations/          D1 schema
scripts/
  upload-private-content/  local photo and copy upload
  export-backup/           private export
public/                generic, nonprivate placeholders only
tests/                 cross-feature tests where useful
README.md               setup, commands, deployment, secret names
PRD.md                  this product specification
```

Use Node 26 LTS as pinned by `.nvmrc`. Choose npm and commit `package-lock.json` before adding dependencies. Add a formatter and linter with the first source contribution. Document and run `dev`, `build`, `test`, and `lint` scripts. Keep tests beside the features they verify or in `tests/`. The repository `.gitignore` excludes generated build output, local configuration, backups, and private photo files; verify new private paths against it before adding assets.

## 10. Roadmap and verification

| Date, WIB    | Planned work and gate                                                                                                                                                                                                  |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| December 1–2 | Provision GitHub Pages and Cloudflare free resources; build the Worker, D1 schema, shared-link wish form, and initial static entry. Deploy the contributor form early enough to share it.                              |
| December 3   | Complete owner moderation, separate passphrases, role checks, and server-enforced cutoff and reveal.                                                                                                                   |
| December 4   | Build the three-photo opening and 12-month portrait slider with placeholders; prepare and test the local private upload command.                                                                                       |
| December 5   | Upload final photos, note, and captions; complete mobile polish and the reply form if launch-critical features are stable. Export a backup.                                                                            |
| December 6   | Rehearse the full journey on phone and desktop with an injected test clock. Verify protected API and photo access, review wishes after the 22:00 cutoff, give the passphrase at 23:00, and send the link around 23:50. |
| December 7   | Observe the midnight reveal and verify the real production gate. Complete the reply form afterward if it was deferred.                                                                                                 |

Automated checks should cover the submission cutoff, midnight boundary, role separation, direct access to private photos before midnight, invalid credentials, input validation, moderation states, and feedback editing. Browser verification should cover a narrow phone viewport and a desktop viewport, touch and keyboard navigation, reduced motion, portrait image fitting, and refreshed-page passphrase behavior. Capture screenshots for visible changes and include verification in any pull request.

### Launch acceptance criteria

1. At 23:59:59 WIB, neither a valid recipient passphrase nor a direct API or media request can retrieve private content. At or after 00:00 WIB, an authenticated open page reveals it without a reload.
2. A refresh prompts for the passphrase again; a tab switch alone does not.
3. The contributor API accepts valid wishes before 22:00 WIB, rejects them at and after the cutoff, and never displays a pending or rejected wish to the recipient.
4. All three opening portraits and all twelve monthly portraits load through protected media requests; the slider works on a phone and by keyboard.
5. Only the owner can approve or reject wishes. Once the reply feature ships, only the recipient can save or edit it, and only she and the owner can read it.
6. Both deployed static bundles and the repository contain no real private photos, private copy, messages, feedback, or secrets.
7. Approved wishes remain available after December 7; the countdown does not restart. Rejected and unreviewed wishes are removed after the agreed 30-day retention period.

## Implementation inputs still to be supplied

- The 15 portrait photo files, mapped to three opening positions and January–December.
- The final opening note and any monthly captions; placeholders are for development only.
- The recipient and owner passphrases, stored privately during deployment, plus the list of people who should receive the contributor link.

## Technical references

- [GitHub Pages is static hosting](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages); [Pages publication and visibility](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).
- [Vite deployment to GitHub Pages](https://vite.dev/guide/static-deploy.html).
- [Cloudflare Pages Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/) and [free plan limits](https://developers.cloudflare.com/pages/platform/limits/).
- [Cloudflare Workers limits](https://developers.cloudflare.com/workers/platform/limits/), [D1 pricing and free limits](https://developers.cloudflare.com/d1/platform/pricing/), and [Workers KV pricing and free limits](https://developers.cloudflare.com/kv/platform/pricing/).
- [OWASP authentication guidance](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html) and [XSS prevention guidance](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html).
