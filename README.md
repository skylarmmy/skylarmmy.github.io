# skylarchive

A static Astro archive organized by medium. The homepage links to Writing, Photography, Video, 3D, Metal, Drawing, Sewing, and Music.

## Run locally

Use Node.js 22.23.4 or later.

```sh
npm ci
npm run dev -- --background
npm run astro -- dev status
npm run astro -- dev logs
npm run astro -- dev stop
```

Run `npm run build` to generate the static site in `dist/`. Run `npm run preview` to inspect that build locally. The empty collection may produce informational warnings until the first entry is added.

## Publish to GitHub Pages

The production site is [skylarmmy.github.io](https://skylarmmy.github.io/). Astro builds static files for the domain root, and the deployment workflow uses Node.js 24 on Ubuntu.

1. In the GitHub repository, open **Settings → Pages** and select **GitHub Actions** as the source.
2. Run `npm ci`, `npm run build`, and `npm run preview` locally. Review new content, its public files and metadata, and the files Git will include.
3. Once the release is approved, commit the site source, lockfile, workflow and public exports. A push to `main` builds and deploys automatically. To rerun it, open **Actions → Deploy to GitHub Pages → Run workflow** and select `main`.

For future updates, edit the Markdown entries and add web-ready exports, preview the production build, then commit the intended files. Everything under `public/` is directly downloadable once published. Keep originals, design sources and private drafts outside `public/`. This workspace uses the ignored `photo-import/` and `media-originals/` directories for originals. The frontmatter flag `draft: true` hides an entry from the site. Keep private drafts in the ignored `drafts/` directory so their source also stays out of Git.

Run photo conversion locally before committing. The production workflow builds from the committed JPEG, audio and video exports and generates WebP thumbnails with Sharp. It does not run the importer or require ExifTool, FFmpeg or macOS media tools. Inspect directly added images and recordings for private metadata before placing them in `public/`.

## Add an artwork

1. Put web-ready media in `public/media/`. Use a flat folder such as `public/media/drawing/` if you want to group files by medium. Astro copies these files as supplied.
2. Create one Markdown file per work in `src/content/artworks/`. Use a unique lowercase filename with hyphens, such as `work-title.md`. Astro uses the filename as the URL slug, so keep it stable after publishing.
3. Fill out the frontmatter. This template stays out of the public archive while `draft` is `true`.

```yaml
---
title: "Replace with the artwork title"
date: "2026"
medium: metal
draft: true
description: "Replace with a short description"
cover:
  src: media/work-cover.webp
  alt: "Describe the artwork shown in this image"
gallery:
  - src: media/work-detail.webp
    alt: "Describe what this detail shows"
    caption: "Optional caption"
dimensions: "20 × 30 cm"
materials: [Steel]
tags: [Process]
process: |
  Add short process notes here.
featured: false
---
```

Only `title` and `medium` are required. Add `date` when you know it. Use `YYYY`, `YYYY-MM`, or `YYYY-MM-DD`. You can also use `year` by itself. Leave `location`, `materials`, `dimensions`, and `description` out when you do not need them. Within each featured or regular group, dated works appear newest first, followed by undated works. The medium IDs are `writing`, `photography`, `video`, `3d`, `metal`, `drawing`, `sewing`, and `music`.

Use gallery images in the order you want them shown. A cover also appears on the detail page unless it is already in the gallery. For a video, add a `video` object with a `src` for a browser-playable file, such as `media/work.mp4`, plus an optional `poster` image and English `captions` WebVTT file. Include captions when the work contains audio information. Media fields also accept direct HTTPS file URLs. Add longer process documentation in the Markdown body using a heading such as `## Process`.

Remove `draft` or set it to `false` when ready. The example medium and filename above would generate `/archive/metal/work-title/`. All Metal works share the same index.

## Add photographs

Put original JPG, JPEG, HEIC, HEIF, MOV, and MP4 files in `photo-import/` and run `npm run import:photos`. To use a different private folder, run `npm run import:photos -- "/path/to/photo export"`. Keep the import folder and originals outside `public/`.

Install ExifTool and FFmpeg with the `libx264` encoder before importing. On macOS, use `brew install exiftool ffmpeg`. For HEIC and HEIF decoding, the importer can use macOS `sips` or `heif-convert` (the `libheif-examples` package on Debian and Ubuntu) if Sharp cannot decode the file. The website build does not require these command-line tools.

Keep Live Photo components together when exporting. The importer first matches embedded Apple content identifiers. It falls back to an unambiguous matching filename stem, preferring pairs in the same folder. It writes a JPEG and an H.264 MP4 with AAC audio when present, and the gallery displays them as one entry. Imports remove GPS, device details, and pairing identifiers from the public copies while retaining the shooting date. Files already imported are skipped, and missing components and conversion failures are printed. An unmatched clip stays in the source folder. If a matching clip arrives later, rerun the import with both originals present.

A valid `YYYY-MM-DD` at the start of the still filename takes precedence over the embedded shooting date. If there is no shooting date, place the original in a four-digit year subfolder such as `photo-import/2026/`. Run `npm run build` after import. Visitors can hover over a Live Photo or activate its **LIVE** control with touch or keyboard. The lightbox includes a **Sound** toggle.

The build also picks up existing `.jpg` and `.jpeg` files in `public/media/photography/<year>/`. Use the importer for new originals so their public copies are sanitized.

A valid `YYYY-MM-DD` at the start of the filename overrides the EXIF capture date (`DateTimeOriginal`). The year folder sets the gallery group, so moving a photo to another year folder changes its group. Photos without a valid date appear after dated photos in their group. Ties are sorted by filename in descending order. The gallery shows resized WebP previews and loads the original JPEG when a visitor opens a photograph.

## Add a written piece

Create a Markdown file in the same folder with `title` and `medium: writing`. Write the piece below the closing frontmatter delimiter. Markdown headings, links, quotes, and lists render on the detail page. Start with level-two headings because the title already supplies the level-one heading.

Add an optional `preview` to the frontmatter to display a manually selected excerpt on the Writing archive. Use a quoted string for one line or a YAML literal block to preserve line breaks. The archive displays the preview as plain text at its full length. Omit the field to show only the title.

```yaml
preview: |-
  是操场
  还是情场？
```

## Add music

Drop `.m4a`, `.mp3`, `.wav`, or `.flac` recordings into `public/media/music/` and run `npm run build`. A flat directory is enough. The archive uses the embedded title when available and otherwise displays the filename without its extension. The original files are served as supplied. Playback depends on the codec supported by the visitor's browser.

To add an optional description, create a Markdown file in `src/content/music/` and set `file` to the exact filename relative to `public/media/music/`. Use `description` for a short note and the Markdown body for longer notes.

```markdown
---
file: "recording.m4a"
description: "Your optional note."
---
```

To use hand-drawn controls, edit `src/components/MusicArchive.astro`. Replace the contents of the `data-play-label` and `data-pause-label` spans with your artwork and keep the accessible button label. Style the native `data-seek` range input with your artwork for the track and thumb. Keep the button and input elements and their `data-*` hooks so keyboard control and playback in `src/components/music-player.ts` still work.

## Replace illustrations and style the site

- Replace files in `public/illustrations/` to keep the existing paths. If the extension or filename changes, update the corresponding `illustration` in `src/data/categories.ts`. SVG, transparent PNG, and WebP work in the same illustration frame.
- Change colors, typography, widths, spacing, illustration scales, angles, and motion timing in `src/styles/tokens.css`. Shared styling lives in `src/styles/global.css`. Medium-specific offsets live on the homepage.
- To add a custom font, put the font in `public/fonts/`, declare it with `@font-face` in the shared stylesheet, and update the relevant typography token. Keep a readable fallback.
- Swap navigation visuals in `Navigation.astro` and `BackLink.astro`, and category visuals in `Illustration.astro`. Keep the real links and accessible names when introducing drawn labels or icons.

## Add a medium

Add an entry to `src/data/categories.ts` with a unique URL-friendly `id`, a display `title`, and an `illustration`. Add the asset to `public/illustrations/`. The new medium automatically receives a homepage link, category index, and valid frontmatter value. Optionally add a `data-medium` style in `src/pages/index.astro` to adjust its position. When changing an existing ID, update the corresponding artwork frontmatter and any links to the old URLs.

## Guestbook

The static Guestbook sends anonymous submissions to a Cloudflare Worker. D1 keeps
each submission private until its `approved_at` is set. The public page displays
the latest 100 approved messages, newest approval first.

The database ID is configured in `guestbook/wrangler.toml`. From `guestbook/`,
run `npx wrangler login` and sign in to the Cloudflare account that owns the
database. Then run:

```sh
npx wrangler d1 execute skylarchive-guestbook --remote --file=schema.sql
npx wrangler deploy
```

The GitHub Pages workflow defaults to the production Worker endpoint. To deploy
against a different Worker, set the GitHub repository Actions variable
`PUBLIC_GUESTBOOK_API_URL` to its URL with `/messages` appended. Local builds
without an API URL show the guestbook as unavailable.

Use the Cloudflare D1 console to review submissions. This query lists the private queue:

```sql
SELECT id, name, body, submitted_at
FROM messages WHERE approved_at IS NULL ORDER BY id;
```

To publish a reviewed message, replace `42` with its ID:

```sql
UPDATE messages SET approved_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = 42 AND approved_at IS NULL;
```

Leave a submission pending to keep it private. To discard it, delete its row in
the D1 console. Approved messages appear on the next page load.
