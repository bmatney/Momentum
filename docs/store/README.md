# Google Play listing

Everything shown on the Momentum Play Store page, kept with the code so it stays in step
with each release.

| Path | Play Console field | Limits |
|---|---|---|
| `listing/short-description.txt` | Short description | 80 characters |
| `listing/full-description.txt` | Full description | 4,000 characters |
| `screenshots/*.png` | Phone screenshots (upload in file-name order) | 2–8 images; 1080×1920 keeps them within Play's 2:1 limit |
| `feature-graphic/feature-graphic-1024x500.png` | Feature graphic | exactly 1024×500, no transparency |
| `release-notes/<version>.txt` | Release notes for that version | 500 characters inside `<en-US>` |

Play Console location: **Grow users → Store presence → Store listings → Default store
listing**. Changes to a live listing go to **Publishing overview** and are reviewed by
Google before they appear. If another change is already in review, sending a new one
restarts that review, so send listing updates once earlier reviews have finished.

## Updating the images

```bash
npx playwright install chromium   # once
npm run store:assets
```

This builds the app, then `scripts/store-assets.mjs` captures the six screenshots from the
production build (Chromium at 360×640, 3× density, a fixed clock and scripted dice, so
reruns are identical) and renders the feature graphic from `feature-graphic/feature.html`,
which uses `docs/artwork/splash.png` and the app font in `public/fonts/`. Change the match
or wording in those two files, rerun, and review the PNGs before uploading.

## Notes

- Keep "UniVersus" out of the images and the short description; the full description names
  it once with the unofficial / not-affiliated statement.
- The Data safety form declares no data collected or shared; keep it that way unless the
  app starts sending data off the device.
- AI asset declaration on the listing: "Don't label assets" (Dec 4, 2026).
- Each build uploaded to a store is tagged in git, e.g. `v1.1.0-build3`.
