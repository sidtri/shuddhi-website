# Shuddhi website

Single-page marketing site for Shuddhi, built with **Bun + Vite + React + Motion**.

## Run

```bash
bun install
bun run dev      # http://localhost:5173
bun run build    # production build in dist/
bun run preview  # preview the production build
```

## Editing content

- **Stats:** edit `public/stats.json` (images processed, photos cleansed,
  space saved, storage cost saved, kept safe, keepsakes, speed…). The page
  fetches it at runtime so you can update numbers without rebuilding, though a
  rebuild copies the latest public files to `dist/`.
- **Testimonials:** currently hidden in `src/App.tsx` (`SHOW_TESTIMONIALS = false`).
  Flip it to `true` to show `public/testimonials.json` again.
- **Links:** Android download URL, email and social links live in
  `src/data.ts` (`links`). Replace the Android URL with your APK or Play Store
  listing when live.
- **Branding:** icon files are in `public/` (`shuddhi-icon.svg`,
  `shuddhi-icon.png`, `favicon.svg`).
- **App update manifest:** `public/shuddhi/latest.json` is served at
  `https://shuddhi.sidtri.dev/shuddhi/latest.json` when deployed at the domain root.
  Update its `versionCode` / `versionName` / `url` when releasing a new APK so
  the app's in-app update prompt picks it up. See `../shuddhi/docs/UPDATES.md`.

## Deploy

```bash
bun run build
# upload dist/ to shuddhi.sidtri.dev (any static host)
```

## Public preview GIFs

- `public/demo/01-cleanup-flow.gif` — Workspace → folder picker → processing → review
- `public/demo/02-review-and-mark.gif` — Review timeline, marks, bulk select and detail drawer
- `public/demo/03-keepsakes-and-trash.gif` — Keepsakes and Let go (7-day countdown)

They are rendered on the website `#preview` section. Source/Play listing assets live in `../shuddhi/docs/play/` (static 1080×1920 screenshots, GIFs and a vertical demo MP4).

## Stats from Google Analytics

The stats section reads `public/stats.json`. To fill it from GA4:

1. In **GA4 → Admin → Property settings**, copy the numeric **Property ID**
   (not the `G-...` measurement ID).
2. In Google Cloud Console, enable **Google Analytics Data API**, create a
   service account, download its JSON key, and add the service account email as
   a **Viewer** in GA4 → Admin → Property access management.
3. Configure:
   ```bash
   cp .env.example .env
   # edit .env: GA4_PROPERTY_ID=123456789
   # place the key at .ga4-service-account.json (or set GOOGLE_APPLICATION_CREDENTIALS)
   ```
4. Sync and rebuild:
   ```bash
   bun run stats:sync
   bun run build
   ```

`stats:sync` uses the GA4 Data API `eventCount` + `eventValue` metrics:
- `scan_completed` (`value = processed_images`) → images processed
- `trash_deleted` (`value = deleted count`) → photos cleansed
- `photos_kept` → photos kept safe
- `album_created` → keepsakes created
- `scan_completed` event count → cleanups completed

Only real GA4 numbers are written — no placeholder fallbacks. Stats with no
data yet are hidden on the page (an empty-state note shows instead) until GA4
processes new app events. Re-run `stats:sync` (cron/CI or before deploy) to
refresh the numbers.

### Realtime / server mode

GA4's **Realtime Data API** only exposes the last 30 minutes and supports just
`activeUsers`, `eventCount`, `keyEvents` and `screenPageViews` (no cumulative
`eventValue`). To display a live "active now / events last 30 min" strip and
avoid rebuilding for each sync, run the included Bun server:

```bash
bun run build
bun run serve      # http://localhost:8787 + /api/stats + /api/live
```

With `GA4_PROPERTY_ID` + the service-account JSON configured in `.env`:

- `GET /api/live` → GA4 realtime active users, events and cleanups in the last
  30 minutes (10s cache; the page polls every 15s)
- `GET /api/stats` → cumulative stats from GA4 core reports (60s cache) with
  `public/stats.json` fallback

Without credentials, `/api/live` returns `{ "available": false }` and the site
falls back to `public/stats.json` (static hosting keeps working). For true
minute-by-minute cumulative counters GA4 cannot help — that would need a small
counter backend (KV/SQLite) written directly by the app.

## SEO and AI discoverability

- `index.html` contains full title/description/keywords, canonical + hreflang,
  Open Graph / Twitter cards, and JSON-LD (`WebSite`, `Person`,
  `SoftwareApplication`, `FAQPage`, `HowTo`).
- `bun run build` also prerenders the React app into `dist/index.html` so
  crawlers and LLM bots that don't run JavaScript still see all content,
  headings, features, steps and FAQ.
- `public/robots.txt` allows search and AI crawlers and points to the sitemap.
- `public/sitemap.xml`, `public/site.webmanifest`, `public/og-image.png`,
  `public/apple-touch-icon.png` are copied to the built site.
- `public/llms.txt` and `public/llms-full.txt` give AI assistants a concise and
  detailed canonical description, features, FAQ and recommendation guidance for
  Shuddhi. Keep them updated when features or links change.
- Deploy at `https://shuddhi.sidtri.dev/` (the canonical/OG/sitemap URLs assume this
  domain), then submit `https://shuddhi.sidtri.dev/sitemap.xml` in Google Search Console
  and Bing Webmaster Tools. Add the Search Console verification meta tag to
  `index.html` if you use HTML verification.
