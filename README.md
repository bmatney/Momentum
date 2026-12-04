# Momentum

A two-player life tracker for UniVersus, built with React and Capacitor.

## Development

- `npm ci` installs the locked dependencies.
- `npm run dev` starts the web preview.
- `npm run lint` checks source code, excluding generated native web assets.
- `npm test` checks game state, Undo, reset, saved-game recovery and version sync.
- `npm run test:e2e` drives the production build in a Chromium phone (Android engine)
  and a WebKit phone (iOS engine): setup, life changes, history and Undo, the attack
  calculator, a full best-of-three match, the dice roll, reload recovery, reset options,
  small-screen layout, dialog keyboard access and screen reader announcements. Run `npx playwright install chromium webkit`
  once first. CI runs both suites on every pull request.
- `npm run build` produces the production web app in `dist/`.

## Native builds

After web changes, run `npm run build`, then `npx cap copy ios` and/or
`npx cap copy android` before building in Xcode or Android Studio.
Use `npx cap sync` when native plugin dependencies change.

The iOS app uses a scene manifest and `SceneDelegate`, with `Main.storyboard`
creating the Capacitor bridge. Scene URL events are forwarded to Capacitor.

## Saved games

The current match is saved locally after state changes under `momentum.game.v1`.
Starting life, current life, first player, pending dice results, and Undo history
are restored on launch. Temporary attack-panel edits are not saved.
Invalid or unsupported saved data falls back to a fresh match. Failed writes
show an in-app warning. Clearing app data removes the saved match.

## Companion features

- Roll winners choose first or second; the highlighted player is the first player.
- Attack buttons preview damage. Throw applies half damage, rounded up, on a full block.
- History shows health changes in reverse order and supports Undo.
- Optional player names and vibration/screen-awake settings are saved locally.
- Help includes rules, privacy, support contact, and the unofficial-app notice.
- Barlow Condensed is bundled for offline use under the license in `public/fonts/OFL.txt`.

Settings use `momentum.preferences.v1`; existing `momentum.game.v1` saves remain compatible.
Public privacy/support URLs and confirmed store versions are still required by `npm run release:check`.

## Publishing and contact accounts

See [release account references](docs/release-accounts.md) before publishing.
Public support and other Momentum communications use momentumuvs@gmail.com.

## Releases

### Version numbers

The version is kept in one place, `package.json`: `version` is the marketing version
(currently 1.1.1) and `buildNumber` is the build number shared by both stores (iOS build,
Android version code). Android reads both values from `package.json` at build time;
the Xcode project is updated by script and `npm test` fails if it drifts.

```bash
npm run version:show
npm run version:bump            # build number +1 (use before every store upload)
npm run version:bump -- patch   # also: minor, major; the build number always goes up
npm run version:sync            # rewrite the Xcode project from package.json
```

Google Play never accepts a build number twice (build 2 was uploaded on Oct 29, 2026
and build 3 on Nov 29, 2026), so bump before each upload. After confirming the new
number is unused on both stores, set `confirmedStoreVersion` in `release.config.json`
to the exact string `npm run release:check` asks for, such as `"1.1.0 (4)"`; any later
bump invalidates that confirmation automatically.
Android uses Gradle 9.9.3 and AGP 9.5.3 (Android Studio 2026.2.2 or newer); targets
remain Android API 36 and iOS 15+.
The oldest web engines supported are iOS Safari 15.0 and Android System WebView 91
(Android 10 without WebView updates, tested on an emulator). Vite targets those for
syntax; `npm run lint` rejects JavaScript built-ins newer than ES2021 (such as
`Array.prototype.at`, Chrome 92) in `src/`, and `npm test` fails if a `dvh`-style
viewport unit lacks a `vh` fallback. This does not replace testing on the oldest devices.

The unused `@capacitor/assets` generator was removed to eliminate its vulnerable
transitive dependencies. Existing native icons and splash assets remain in the
repository; their master artwork (`icon.png`, 2732×2732, and `splash.png`) is kept in
`docs/artwork/` and is not part of any build. The `xcode` parser's `uuid` dependency is overridden to 11.1.1 or newer
within major 11; parser, UUID generation and project serialization were checked.
Review this override when Capacitor updates its parser dependency.

Public support and privacy pages are maintained in `docs/site/` and published
from the `gh-pages` branch at https://bmatney.github.io/Momentum/ and
https://bmatney.github.io/Momentum/privacy.html. Both live pages were verified,
and their URLs are configured in `release.config.json`. The policy's Markdown copy is
`docs/privacy.md` (checked by `npm run release:check`); keep it in step with
`docs/site/privacy.html`.
Do not mark the release check complete until the store version numbers are verified.

The Google Play listing (descriptions, screenshots, feature graphic and release notes) is
kept in [`docs/store/`](docs/store/README.md); `npm run store:assets` regenerates its
images. Every build uploaded to a store is tagged in git, such as `v1.1.0-build3`.

## Signed Android release

Release signing is configured in Gradle and reads two inputs:

- `android/keystore.properties` (git-ignored) with the keystore path and key alias.
  Copy `android/keystore.properties.example` to create it. It never contains passwords.
- The `MOMENTUM_KEYSTORE_PASSWORD` environment variable (and `MOMENTUM_KEY_PASSWORD`
  if the key password differs from the keystore password).

To build a signed bundle for Google Play, first run `npm run version:bump` so the
build number is one Play has never seen, then run:

```bash
scripts/android-release.sh
```

It prompts for the keystore password without echoing it, runs `npm run check`,
syncs Capacitor, builds `bundleRelease`, verifies the signature, and copies the
bundle to `~/Documents/Momentum-<version>-build<code>.aab` (pass another folder as
the first argument to change that). Without `keystore.properties`, release builds
are produced unsigned, as before.

## Web app

The installable web app is hosted at https://bmatney.github.io/Momentum/play/.
Use `npm run build:web` to build into `work/web-dist`; the normal `npm run build`
continues to produce the native app assets in `dist` without a service worker.
Web-only files (the app manifest and install icons) live in `web-public/` and are
added to the web build only, so the iOS and Android apps don't ship them.
Run `python3 scripts/publish-web.py` to publish the web output to the `play/`
subtree of `gh-pages`. This preserves the support and privacy pages, replaces
old web assets, and refuses a non-fast-forward update.

The generated service worker precaches the complete build, including lazy plugin
chunks, fonts, and icons. It only handles requests inside `/Momentum/play/`.
Updates wait until existing clients close; there is no forced reload or
skip-waiting action during a match. Reopen online between matches for updates.
Saved games stay in local browser storage and do not sync with native installs.
Browser storage eviction or clearing site data can remove offline files and saves.

On iPhone, open in Safari and choose Share → Add to Home Screen. On Android,
choose Install app / Add to Home screen from the browser menu. Allow the initial
online load to complete before going offline. Browser support determines wake
lock and orientation locking; vibration is unavailable in iPhone web apps.

Validation: lint and 24 game tests passed; both native and web builds passed.
Chrome loaded the web build at its deployment path; after stopping the local
server, reload restored the match and elapsed timer, and health/undo still worked.
Physical iPhone Home Screen installation still requires a device check.
