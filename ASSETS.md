# What to prepare

Put all personal material in the ignored `private/` folder. Nothing from that folder is bundled into either static site or committed to Git.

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

Copy [content.example.json](content.example.json) to `private/content.json`. Replace `heroTitle` with your short opening headline and `openingNote` with your note. Add a brief, descriptive `altText` for every photo. Monthly `caption` values are optional; leave them empty if you prefer the month and photo to speak for themselves. Separate caption paragraphs with `\n\n`; longer multi-paragraph captions become short manual text pages while the photo stays in place. Keep all personal writing in the ignored `private/content.json`; never put it in `content.example.json`, `src/`, `public/`, or `index.html`.

The interface is in English. Your note and contributors' wishes can use natural language and emoji.

## Your private letter

The birthday story has one tap-to-open letter after the monthly photos. Edit the single object in the `letters` array of ignored `private/content.json`: give it a short `title`, your own `body`, and an optional `signoff`. You can use paragraph breaks inside a JSON string as `\n\n`. Write about anything you want her to hear; the sample title is only a starting point.

The owner preview shows a sample letter until its body is written. An empty draft is **not sent to her site**. After writing it, run `npm run upload:content -- --partial` and check that the owner desk says **Your letter: Ready**. Keep the real letter in `private/content.json`, never in public source files.

## Scripture quote

The italic scripture section appears immediately after the 2026 photo journey. Its `reference` and `text` live in the `verse` object of ignored `private/content.json`. The selected passage is **Matius 13:18–23**, using the wording supplied by the owner. Leave `text` empty to omit the section. The owner desk reports whether the quote is ready.

## Passphrases and invitation

Prepare a personal passphrase to give her at **23:00 WIB on December 6**. Keep it distinct from your owner passphrase. The owner passphrase, shared invitation token, and session signing secret are already generated in the ignored `private/secrets.json`; see [README.md](README.md) for deployment. Give contributors only their shared wish link. Send her the site link around **23:50 WIB**, without the contributor token.

## When the files are ready

Run `npm run upload:content` to send all 15 photos to private Cloudflare KV storage and the headline, note, captions, and completed letter, and scripture quote to D1. While preparing photos, `npm run upload:content -- --partial` uploads the writing and any photos already present. Use `npm run upload:content -- --local` for local rehearsal. The owner page has a readiness check that lists any missing photos. The full story stays locked until **00:00 WIB on December 7**.
