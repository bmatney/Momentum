import { test, expect } from '@playwright/test';
import { setupDialog, startGame } from './helpers.js';

// The smallest phones the app supports, plus the default device for each project.
const smallScreens = [
  { name: 'small phone (320×568)', viewport: { width: 320, height: 568 } },
  { name: 'compact phone (375×667)', viewport: { width: 375, height: 667 } },
];

async function expectNoHorizontalScroll(page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow, 'page should not scroll sideways').toBeLessThanOrEqual(0);
}

async function boxes(locator) {
  const result = [];
  for (const item of await locator.all()) if (await item.isVisible()) result.push(await item.boundingBox());
  return result;
}

const overlaps = (a, b) => a.x < b.x + b.width - 1 && b.x < a.x + a.width - 1 && a.y < b.y + b.height - 1 && b.y < a.y + a.height - 1;

for (const screen of [{ name: 'device default' }, ...smallScreens]) {
  test.describe(screen.name, () => {
    if (screen.viewport) test.use({ viewport: screen.viewport });

    test('setup screen fits the width and every control is reachable', async ({ page }) => {
      await page.goto('/');
      const setup = setupDialog(page);
      await expect(setup).toBeVisible();
      await expectNoHorizontalScroll(page);
      const width = page.viewportSize().width;
      for (const box of await boxes(setup.getByRole('button'))) {
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(width + 0.5);
      }
    });

    test('game screen controls stay on screen, apart and large enough to tap', async ({ page }) => {
      await page.goto('/');
      await startGame(page, { p1: 'Bartholomew-Longname', p2: 'Cameron' });
      await expectNoHorizontalScroll(page);

      const { width } = page.viewportSize();
      const controls = page.locator('.game-area').getByRole('button');
      const all = await boxes(controls);
      expect(all.length).toBeGreaterThanOrEqual(10);
      for (const box of all) {
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(width + 0.5);
      }

      // Life buttons are the most-used targets: keep them at least 44px and not touching.
      const lifeButtons = page.getByRole('button', { name: /^(Increase|Decrease) player [12] life$/ });
      const lifeBoxes = await boxes(lifeButtons);
      expect(lifeBoxes).toHaveLength(4);
      for (const box of lifeBoxes) {
        expect(box.width).toBeGreaterThanOrEqual(44);
        expect(box.height).toBeGreaterThanOrEqual(44);
      }
      for (let i = 0; i < all.length; i++) {
        for (let j = i + 1; j < all.length; j++) {
          expect(overlaps(all[i], all[j]), `buttons ${i} and ${j} overlap`).toBe(false);
        }
      }
    });
  });
}

test('dialogs trap focus and close with Escape for keyboard users', async ({ page }) => {
  await page.goto('/');
  await startGame(page);
  // Open with the keyboard: Safari does not focus buttons that are tapped, so focus
  // return only applies to keyboard (and switch-control) users.
  await page.getByRole('button', { name: 'Help' }).focus();
  await page.keyboard.press('Enter');
  const help = page.getByRole('dialog', { name: 'Help and settings' });
  await expect(help).toBeVisible();
  await expect(help.getByRole('button', { name: 'Close' })).toBeFocused();

  // Shift+Tab from the first control wraps to the last focusable element in the dialog.
  await page.keyboard.press('Shift+Tab');
  const focusedInside = await help.evaluate(dialog => dialog.contains(document.activeElement));
  expect(focusedInside).toBe(true);

  await page.keyboard.press('Escape');
  await expect(help).toBeHidden();
  await expect(page.getByRole('button', { name: 'Help' })).toBeFocused();
});
