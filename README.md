# SKYLARchive

A static Astro archive organized by medium. The homepage links to Writing, Photography, Video, Animation, 3D, Metal, Drawing, and Sewing.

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

## Add an artwork

1. Put web-ready media in `public/media/`. Use descriptive filenames and export images at the size you need. Astro copies these files as supplied.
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

`title`, `date`, and `medium` are required. Quote a year or date in `YYYY-MM-DD` format. The medium IDs are `writing`, `photography`, `video`, `animation`, `3d`, `metal`, `drawing`, and `sewing`. Remove any optional fields you do not need. Featured works appear first within their medium, followed by the newest work first. Tags describe works within a medium.

Use gallery images in the order you want them shown. A cover also appears on the detail page unless it is already in the gallery. For a video, add a `video` object with a `src` for a browser-playable file, such as `media/work.mp4`, plus an optional `poster` image and English `captions` WebVTT file. Include captions when the work contains audio information. Media fields also accept direct HTTPS file URLs. Add longer process documentation in the Markdown body using a heading such as `## Process`.

Remove `draft` or set it to `false` when ready. The example medium and filename above would generate `/archive/metal/work-title/`. All Metal works share the same index.

## Add a written piece

Create a Markdown file in the same folder with `title`, `date`, and `medium: writing`. Write the piece below the closing frontmatter delimiter. Markdown headings, links, quotes, and lists render on the detail page. Start with level-two headings because the title already supplies the level-one heading.

## Replace illustrations and style the site

- Replace files in `public/illustrations/` to keep the existing paths. If the extension or filename changes, update the corresponding `illustration` in `src/data/categories.ts`. SVG, transparent PNG, and WebP work in the same illustration frame.
- Change colors, typography, widths, spacing, illustration scales, angles, and motion timing in `src/styles/tokens.css`. Shared styling lives in `src/styles/global.css`. Medium-specific offsets live on the homepage.
- To add a custom font, put the font in `public/fonts/`, declare it with `@font-face` in the shared stylesheet, and update the relevant typography token. Keep a readable fallback.
- Swap navigation visuals in `Navigation.astro` and `BackLink.astro`, and category visuals in `Illustration.astro`. Keep the real links and accessible names when introducing drawn labels or icons.

## Add a medium

Add an entry to `src/data/categories.ts` with a unique URL-friendly `id`, a display `title`, and an `illustration`. Add the asset to `public/illustrations/`. The new medium automatically receives a homepage link, category index, and valid frontmatter value. Optionally add a `data-medium` style in `src/pages/index.astro` to adjust its position. When changing an existing ID, update the corresponding artwork frontmatter and any links to the old URLs.
