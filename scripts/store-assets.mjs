// Regenerates the Google Play listing images in docs/store/:
//   screenshots/*.png       1080×1920 phone screenshots of the production build
//   feature-graphic/*.png   1024×500 feature graphic rendered from feature.html
// Run with: npm run store:assets   (builds first; needs `npx playwright install chromium` once)
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdirSync, readFileSync, existsSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const store = join(root, 'docs/store');
const PREVIEW_PORT = 4317;
const STATIC_PORT = 4318;
const START = new Date('2026-12-05T18:00:00'); // fixed clock: identical timer readings every run

const waitFor = async url => {
  for (let i = 0; i < 100; i++) {
    try { if ((await fetch(url)).ok) return; } catch { /* not up yet */ }
    await new Promise(r => setTimeout(r, 100));
  }
  throw new Error(`Server did not start: ${url}`);
};

// The production build, as the native apps ship it.
const preview = spawn('npx', ['vite', 'preview', '--port', String(PREVIEW_PORT), '--strictPort'], { cwd: root, stdio: 'ignore' });
// The repo itself, so feature.html can load the artwork and font over http (canvas needs same-origin).
const types = { '.html': 'text/html', '.png': 'image/png', '.woff2': 'font/woff2', '.css': 'text/css' };
const files = createServer((req, res) => {
  const path = normalize(join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  if (!path.startsWith(root) || !existsSync(path)) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'Content-Type': types[extname(path)] || 'application/octet-stream' }).end(readFileSync(path));
}).listen(STATIC_PORT, '127.0.0.1');

const browser = await chromium.launch();
try {
  await waitFor(`http://localhost:${PREVIEW_PORT}/`);
  const shots = join(store, 'screenshots');
  mkdirSync(shots, { recursive: true });

  const newPhone = async () => {
    const context = await browser.newContext({
      viewport: { width: 360, height: 640 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true,
      reducedMotion: 'reduce', colorScheme: 'dark',
    });
    const page = await context.newPage();
    await page.clock.install({ time: START });
    await page.goto(`http://localhost:${PREVIEW_PORT}/`);
    await page.evaluate(() => document.fonts.ready);
    return page;
  };
  const shot = async (page, name) => {
    await page.evaluate(() => document.activeElement?.blur());
    await page.waitForTimeout(150);
    await page.screenshot({ path: join(shots, name) });
    console.log(`docs/store/screenshots/${name}`);
  };
  const setup = page => page.getByRole('dialog', { name: 'Game setup' });
  const names = async page => {
    await setup(page).getByLabel('Player 1 name').fill('Alex');
    await setup(page).getByLabel('Player 2 name').fill('Sam');
  };
  const lifeOf = async (page, player) => Number(await page.locator('.player')
    .filter({ has: page.getByRole('button', { name: `Open attack panel for player ${player}` }) })
    .locator('.life-total').textContent());
  const openAttack = async (page, player, damage, zone = 'HIGH') => {
    await page.getByRole('button', { name: `Open attack panel for player ${player}` }).click();
    const attack = page.getByRole('dialog', { name: 'Attack calculation' });
    for (let d = 4; d < damage; d++) await attack.getByRole('button', { name: 'Increase Damage' }).click();
    for (let d = 4; d > damage; d--) await attack.getByRole('button', { name: 'Decrease Damage' }).click();
    await attack.getByRole('button', { name: zone, exact: true }).click();
    return attack;
  };
  const hit = async (page, player, damage) => {
    const attack = await openAttack(page, player, damage);
    await attack.getByRole('button', { name: `No block: apply ${damage} damage` }).click();
  };

  { // Setup screen
    const page = await newPhone();
    await names(page);
    await shot(page, '04-setup.png');
    await page.context().close();
  }
  { // Dice roll: Alex 17, Sam 5
    const page = await newPhone();
    await names(page);
    await page.evaluate(() => { const r = [0.8, 0.2], o = Math.random; Math.random = () => (r.length ? r.shift() : o()); });
    await setup(page).getByRole('button', { name: /ROLL D20s/ }).click();
    await setup(page).getByRole('status').filter({ hasText: 'Alex rolled 17' }).waitFor();
    await shot(page, '03-dice.png');
    await page.context().close();
  }
  { // A match: Alex wins game 1, game 2 in progress, then Alex takes the match
    const page = await newPhone();
    await names(page);
    await setup(page).getByRole('button', { name: 'Alex', exact: true }).click();
    await page.clock.fastForward('09:30');
    await hit(page, 2, 7); await hit(page, 1, 5); await hit(page, 2, 6); await hit(page, 2, 12);
    await page.getByRole('dialog', { name: 'Game result' }).getByRole('button', { name: 'Next game' }).click();
    await setup(page).getByRole('button', { name: 'Sam', exact: true }).click();
    await page.clock.fastForward('03:12');
    await hit(page, 1, 6); await hit(page, 2, 5); await hit(page, 1, 3);
    await page.getByRole('button', { name: 'Decrease player 2 life' }).click();
    await hit(page, 2, 4);
    await shot(page, '01-match.png');
    const attack = await openAttack(page, 2, 6, 'MID');
    await shot(page, '02-attack.png');
    await attack.getByRole('button', { name: 'Close Attack' }).click();
    await page.getByRole('button', { name: 'History' }).click();
    await shot(page, '05-history.png');
    await page.getByRole('dialog', { name: 'Health history' }).getByRole('button', { name: 'Close' }).click();
    await hit(page, 2, await lifeOf(page, 2));
    await page.getByRole('dialog', { name: 'Game result' }).getByRole('heading', { name: 'Alex wins the match!' }).waitFor();
    await shot(page, '06-match-win.png');
    await page.context().close();
  }
  { // Feature graphic
    const page = await browser.newPage({ viewport: { width: 1024, height: 500 }, deviceScaleFactor: 1 });
    await page.goto(`http://127.0.0.1:${STATIC_PORT}/docs/store/feature-graphic/feature.html`);
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => window.ready);
    await page.screenshot({ path: join(store, 'feature-graphic/feature-graphic-1024x500.png') });
    console.log('docs/store/feature-graphic/feature-graphic-1024x500.png');
    await page.close();
  }
} finally {
  await browser.close();
  preview.kill();
  files.close();
}
