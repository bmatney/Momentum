<p align="center">
  <img src="docs/store/feature-graphic/feature-graphic-1024x500.png" alt="Momentum: life and match tracker" width="720">
</p>

# Momentum

**A life and match tracker for two-player UniVersus games.**

Momentum replaces pen, paper and dice at the table. Lay your phone between you and
your opponent: each player's half of the screen faces them, with big life totals and
buttons made for quick taps in the middle of a game. It handles the bookkeeping
around a match too: who goes first, attack damage, best-of-three results and the round
clock, so you can keep your attention on the cards.

<p align="center">
  <img src="docs/store/screenshots/01-match.png" alt="A match in progress" width="200">
  <img src="docs/store/screenshots/02-attack.png" alt="The attack calculator" width="200">
  <img src="docs/store/screenshots/03-dice.png" alt="Rolling D20s to decide who goes first" width="200">
</p>

## How a match works

**Set up.** Enter both players' names and adjust starting health if your format needs
something other than 25. Pick who goes first, or roll two D20s and let the higher roll
choose to go first or second.

**Play.** Tap + and − to change life totals. Every change goes into the game's health
history, newest first, and Undo takes back the last one, even a winning hit. The player
going first is highlighted on screen.

**Attack.** Tap a player's name to open the attack calculator. Set the attack's speed,
damage and zone (high, mid or low), and turn on Throw if needed. Momentum shows what
the hit does for each block result, no block, half block or full block, so you only
tap the one that happened. A Throw still deals half damage, rounded up, through a full
block. You can also adjust either player's life without leaving the calculator.

**Finish a game.** When a player reaches 0, Momentum records the game and shows the
result. First to two wins takes the match. Draws are recorded without counting as a
win, and the Match screen lets you record a concession or a draw, or correct an earlier
result.

**Keep time.** A 50-minute round timer starts when the first game begins and keeps
running between games, even while the app is closed. It can vibrate when five minutes
are left and when time is up. You can pause it at any time.

**Start over.** Restart a game and keep the match record and timer, or start a new
match to clear both. Names, starting health and settings stay as they are.

<p align="center">
  <img src="docs/store/screenshots/04-setup.png" alt="Game setup" width="200">
  <img src="docs/store/screenshots/05-history.png" alt="Health history" width="200">
  <img src="docs/store/screenshots/06-match-win.png" alt="Match result" width="200">
</p>

## Made for the table

- **Picks up where you left off.** The whole match, including Undo history and the
  timer, is saved after every change, so closing the app or a dead battery doesn't lose
  the game.
- **Works offline.** No sign-in and no internet connection needed.
- **Optional extras.** Vibration on every change, timer alerts, and keeping the screen
  awake during a match. Turn each one on or off in Help.
- **Accessible.** Screen readers announce each player's name with their life total and
  read out every change. Dialogs work with a keyboard.
- **Runs on older phones.** Android 7 and newer, and iPhone with iOS 15 or newer
  through the web app.

## Privacy

Momentum has no account, ads or analytics. Names, matches and settings stay on your
device, and the app doesn't send them anywhere. Read the full
[privacy policy](https://bmatney.github.io/Momentum/privacy.html).

## Get Momentum

- **Android:** in testing on Google Play.
- **Any phone or computer:** use the [web app](https://bmatney.github.io/Momentum/play/).
  To install it, choose **Share → Add to Home Screen** in Safari on iPhone, or
  **Install app** in your browser on Android. Open it once while online, and it then
  works offline.

## Support

Questions or feedback: momentumuvs@gmail.com, or visit the
[support page](https://bmatney.github.io/Momentum/).

## For developers

Momentum is built with React and [Capacitor](https://capacitorjs.com/) for Android,
iOS and the web.

```bash
npm ci
npm run dev
```

See [Developing Momentum](docs/DEVELOPMENT.md) for testing, native builds, releases and
the project layout.

## Credits

Momentum is an unofficial companion app. It is not affiliated with, endorsed by or
sponsored by UVS Games. UniVersus is a trademark of its respective owner.

Momentum Logo designed by Rebecca McCartan.

The Barlow Condensed font by Jeremy Tribby is bundled under the SIL Open Font License.
