# Momentum

Momentum is a two-player life and match tracker for UniVersus, built with React and
[Capacitor](https://capacitorjs.com/) for Android, iOS and the web.

- **Web app:** https://bmatney.github.io/Momentum/play/
- **Support:** https://bmatney.github.io/Momentum/ · momentumuvs@gmail.com
- **Privacy policy:** https://bmatney.github.io/Momentum/privacy.html

Momentum is an unofficial companion app. It is not affiliated with, endorsed by or
sponsored by UVS Games.

## Features

- Life totals for two players facing each other across the table, with Undo and a
  health history
- Player names, adjustable starting health, and choosing or rolling D20s for who goes first
- Attack calculator: speed, damage, zone and Throw, with no, half and full block results
- Best-of-three match record, including concessions, draws and corrections
- 50-minute round timer that keeps running between games and while the app is closed
- Optional vibration, timer alerts and keep-screen-awake
- Works offline; everything is saved on the device. No account, ads or analytics.
- Screen reader support for life totals and life changes

## Getting started

Requirements:

- [Node.js](https://nodejs.org/) 22 or newer (CI uses Node 24)
- For Android: Android Studio 2026.2.2 or newer
- For iOS: macOS with Xcode

```bash
npm ci          # install the locked dependencies
npm run dev     # start the app in a browser with live reload
```

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Production build for the native apps, in `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | ESLint, including a check against JavaScript too new for older phones |
| `npm test` | Unit tests (game logic, saved games, timer, version sync, CSS compatibility) |
| `npm run test:e2e` | End-to-end tests in a Chromium phone and a WebKit phone |
| `npm run check` | Lint, unit tests and build |
| `npm run build:web` | Installable offline web app, in `work/web-dist/` |
| `npm run release:check` | Checks the release configuration before a store upload |
| `npm run version:show` / `version:bump` / `version:sync` | Manage the app version (see [Versions](#versions)) |
| `npm run store:assets` | Regenerate the Google Play screenshots and feature graphic |

## Testing

```bash
npm test
npx playwright install chromium webkit   # once
npm run test:e2e
```

The end-to-end tests drive the production build on a Pixel-sized Chromium phone
(Android's engine) and an iPhone-sized WebKit phone (iOS's engine). They cover setup,
life changes, history and Undo, the attack calculator, a full match, the dice roll,
saving across a reload, reset options, small-screen layout, keyboard access to dialogs
and screen reader announcements.

GitHub Actions runs lint, unit tests, end-to-end tests, an Android build and an iOS
build on every pull request. All of them must pass before a pull request can be merged
into `main`.

## Building the Android and iOS apps

After changing the web app, copy it into the native projects:

```bash
npm run build
npx cap sync        # or: npx cap copy android / npx cap copy ios
```

Then open `android/` in Android Studio or `ios/App/App.xcodeproj` in Xcode, or use
`npx cap open android` / `npx cap open ios`.

Platform targets: Android 7.0 (API 24) and newer, targeting API 36; iOS 15 and newer.
The iOS project uses Swift Package Manager (no CocoaPods).

Android release builds are shrunk with R8. Gradle uses Java 25; Android Studio's
bundled JDK works, and Gradle downloads one if needed.

### Older phones

The app supports web engines back to Android System WebView 91 and iOS Safari 15.0.
Vite compiles syntax for those engines, but not newer built-in functions, so:

- `npm run lint` rejects JavaScript built-ins newer than ES2021 in `src/`
  (for example `Array.prototype.at`).
- `npm test` fails if a CSS rule uses a dynamic viewport unit such as `dvh` without a
  `vh` fallback.

These checks don't replace testing on an old device or emulator.

## Releases

### Versions

The version lives only in `package.json`: `version` is the version name (for example
1.1.1), and `buildNumber` is the build number used by both stores (the Android version
code and the iOS build). Android reads both at build time. The Xcode project is updated
by script, and `npm test` fails if it falls out of sync.

```bash
npm run version:show
npm run version:bump             # build number +1 (before every store upload)
npm run version:bump -- patch    # also minor or major; the build number always goes up
npm run version:sync             # rewrite the Xcode project from package.json
```

Google Play never accepts the same build number twice, so bump it before each upload.
Once you have confirmed the new number hasn't been used in either store, set
`confirmedStoreVersion` in `release.config.json` to the exact value that
`npm run release:check` asks for, such as `"1.1.1 (4)"`. Bumping the version again
invalidates that confirmation.

Each build uploaded to a store is tagged in git as `v<version>-build<number>`, such as
`v1.1.0-build3`.

### Signed Android release

Release signing reads two inputs, and never stores passwords in a file:

- `android/keystore.properties` (ignored by git) with the keystore path and key alias.
  Create it from `android/keystore.properties.example`.
- The `MOMENTUM_KEYSTORE_PASSWORD` environment variable, plus `MOMENTUM_KEY_PASSWORD` if
  the key password is different.

```bash
scripts/android-release.sh [output-folder]
```

The script asks for the keystore password, runs `npm run check`, syncs Capacitor,
builds the release bundle, verifies its signature, and saves it as
`Momentum-<version>-build<number>.aab` in the output folder (`~/Documents` by default).
Without `keystore.properties`, release builds are produced unsigned.

### Google Play listing

The store descriptions, screenshots, feature graphic and release notes are kept in
[`docs/store/`](docs/store/README.md). `npm run store:assets` regenerates the images.

## Web app

```bash
npm run build:web
python3 scripts/publish-web.py
```

`build:web` creates the installable web app in `work/web-dist/`, with a service worker
that caches every file for offline use. `publish-web.py` publishes it to the `play/`
folder of the `gh-pages` branch, using the GitHub CLI (`gh`), and leaves the support
pages there untouched. The web app manifest and install icons live in `web-public/` and
are only added to the web build.

To install it, open the web app in Safari on iPhone and choose **Share → Add to Home
Screen**, or use **Install app** in your browser on Android. Load it once while online
before using it offline. Updates are applied after every Momentum tab or window has been
closed. Matches saved in a browser stay in that browser and don't sync with the native
apps. Vibration, screen wake lock and orientation lock depend on the browser; iPhone web
apps can't vibrate.

## Saved data

Everything is stored locally on the device:

- `momentum.game.v1`: the current match, including life totals, Undo history, dice
  results, match record and round timer
- `momentum.preferences.v1`: player names and settings

Saved data that is invalid or from an unsupported version is ignored, and a new match
starts. If a save fails, the app shows a warning. Clearing the app's data removes
everything.

## Project layout

```text
src/            React app (game logic in game.js, UI in App.jsx and components)
tests/          Unit tests; tests/e2e/ has the Playwright end-to-end tests
public/         Files copied into every build (the bundled font)
web-public/     Web-only files: app manifest and install icons
android/, ios/  Capacitor native projects
scripts/        Release, version, web publishing and store-asset scripts
docs/site/      Support and privacy pages, published on GitHub Pages
docs/store/     Google Play listing text and images
docs/artwork/   Master icon and splash artwork (not part of any build)
docs/privacy.md Privacy policy text (keep in step with docs/site/privacy.html)
```

## Maintenance notes

- Dependabot opens weekly update pull requests for npm, Gradle and GitHub Actions.
  Capacitor packages are grouped so they move together.
- Minor and major updates of the Android Gradle Plugin and `kotlin-stdlib` are skipped.
  The plugin can't be newer than the installed Android Studio supports, and Android lint
  can't read a Kotlin standard library more than one minor version newer than its own.
  Update them together with Android Studio.
- `package.json` overrides the `uuid` package used by the `xcode` parser (which comes in
  through Capacitor's tools) to version 11.1.1 or newer. Revisit this when Capacitor
  updates that dependency.

## Credits

The Barlow Condensed font by Jeremy Tribby is bundled under the SIL Open Font License
(`public/fonts/OFL.txt`). UniVersus is a trademark of its respective owner.
