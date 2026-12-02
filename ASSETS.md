# What to prepare

Put all personal material in the ignored `private/` folder. Nothing from that folder is bundled into GitHub Pages or committed to Git.

## 15 portrait photos

Create `private/photos/` and use **one file for each name below**. Supported extensions are `.webp`, `.jpg`, `.jpeg`, and `.png`; the upload command accepts a different supported extension per photo. Each file must be under 5 MB. Prefer compressed WebP portraits around 1200–1600 pixels on the long side for comfortable mobile loading. The current 14 photos are optimized WebP copies; the original JPEGs are backed up privately.

| Opening collage | Filename stem   | Content               |
| --------------- | --------------- | --------------------- |
| First portrait  | `hero-her-1`    | Her photo             |
| Second portrait | `hero-her-2`    | Another photo of her  |
| Together        | `hero-together` | One photo of you both |

| Monthly slider | Filename stem |
| -------------- | ------------- |
| January 2026   | `month-01`    |
| February 2026  | `month-02`    |
| March 2026     | `month-03`    |
| April 2026     | `month-04`    |
| May 2026       | `month-05`    |
| June 2026      | `month-06`    |
| July 2026      | `month-07`    |
| August 2026    | `month-08`    |
| September 2026 | `month-09`    |
| October 2026   | `month-10`    |
| November 2026  | `month-11`    |
| December 2026  | `month-12`    |

For example, `private/photos/hero-her-1.webp` and `private/photos/month-12.jpg` are valid. Keep the originals in a private backup outside the public repository.

## Your writing

Copy [content.example.json](content.example.json) to `private/content.json`. Replace `heroTitle` with your short opening headline and `openingNote` with your note. Add a brief, descriptive `altText` for every photo. Monthly `caption` values are optional; leave them empty if you prefer the month and photo to speak for themselves. Do not add private writing to `src/`, `public/`, or `index.html`.

The interface is in English. Your note and contributors' wishes can use natural language and emoji.

## Three private letters

The birthday story has three tap-to-open letters after the monthly photos. Edit the `letters` array in ignored `private/content.json`: each letter has a short `title`, your own `body`, and an optional `signoff`. You can use paragraph breaks inside a JSON string as `\n\n`. The three suggested themes are what you admire about her, a shared memory, and your wish for your future together; change the titles and themes however you like.

The owner preview shows sample letters until all three bodies are written. An incomplete set is **not sent to her site**. After writing all three, run `npm run upload:content -- --partial` and check that the owner desk says **Your letters: Ready**. Keep every real letter in `private/content.json`, never in public source files.

## Passphrases and invitation

Prepare a personal passphrase to give her at **23:00 WIB on December 6**. Keep it distinct from your owner passphrase. The owner passphrase, shared invitation token, and session signing secret are already generated in the ignored `private/secrets.json`; see [README.md](README.md) for deployment. Give contributors only their shared wish link. Send her the site link around **23:50 WIB**, without the contributor token.

## When the files are ready

Run `npm run upload:content` to send all 15 photos to private Cloudflare KV storage and the headline, note, captions, and completed letters to D1. While preparing photos, `npm run upload:content -- --partial` uploads the writing and any photos already present. Use `npm run upload:content -- --local` for local rehearsal. The owner page has a readiness check that lists any missing photos. The full story stays locked until **00:00 WIB on December 7**.
