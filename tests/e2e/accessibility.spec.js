import { test, expect } from '@playwright/test';
import { life, startGame } from './helpers.js';

const announcer = page => page.locator('.life-announcer');
// The announcer alternates a trailing no-break space so repeated text is re-announced.
const announced = text => new RegExp(`^${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\u00a0?$`);

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await startGame(page);
});

test('screen readers hear each life total with the player name', async ({ page }) => {
  // What assistive technology sees for each player: the name, then "Name: 25 life",
  // never a bare number.
  const players = page.locator('.player');
  await expect(players.nth(0)).toMatchAriaSnapshot(`
    - button "Open attack panel for player 2": Cameron
    - text: /0 \\/ 2 game wins Cameron. 25 life/
  `);
  await expect(players.nth(1)).toMatchAriaSnapshot(`
    - button "Open attack panel for player 1": Brian
    - text: /Goes first 0 \\/ 2 game wins Brian. 25 life/
  `);
  // The large number is hidden from screen readers but still shown on screen.
  await expect(life(page, 1)).toHaveAttribute('aria-hidden', 'true');
  await expect(life(page, 1)).toBeVisible();
  // Nothing is announced before any change.
  await expect(announcer(page)).toHaveText('');
});

test('announces life changes from buttons, the attack calculator and Undo', async ({ page }) => {
  await expect(announcer(page)).toHaveAttribute('role', 'status');

  await page.getByRole('button', { name: 'Decrease player 2 life' }).click();
  await expect(announcer(page)).toHaveText(announced('Cameron: 24 life'));

  await page.getByRole('button', { name: 'Open attack panel for player 1' }).click();
  await page.getByRole('dialog', { name: 'Attack calculation' })
    .getByRole('button', { name: 'No block: apply 4 damage' }).click();
  await expect(announcer(page)).toHaveText(announced('Brian: 21 life'));

  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(announcer(page)).toHaveText(announced('Brian: 25 life'));

  // Visible totals and the screen reader text stay in step.
  await expect(life(page, 1)).toHaveText('25');
  await expect(page.locator('.player').nth(1)).toContainText('Brian: 25 life');
});

test('announces the same total again after a new match', async ({ page }) => {
  // Brian goes to 24, a new match silently resets to 25, then Brian goes to 24 again:
  // two identical consecutive announcements. A live region whose text doesn't change
  // stays silent, so the second one must still differ in its text content.
  await page.getByRole('button', { name: 'Decrease player 1 life' }).click();
  const first = await announcer(page).textContent();
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await page.getByRole('dialog', { name: 'Reset game?' }).getByRole('button', { name: 'New match' }).click();
  await page.getByRole('dialog', { name: 'Game setup' }).getByRole('button', { name: 'Brian', exact: true }).click();
  await expect(announcer(page)).toHaveText(first);
  await page.getByRole('button', { name: 'Decrease player 1 life' }).click();
  const second = await announcer(page).textContent();
  expect(first.trim()).toBe('Brian: 24 life');
  expect(second.trim()).toBe('Brian: 24 life');
  expect(second).not.toBe(first);
});

test('does not announce while setting up a new game', async ({ page }) => {
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await page.getByRole('dialog', { name: 'Reset game?' }).getByRole('button', { name: 'New match' }).click();
  await page.getByRole('dialog', { name: 'Game setup' })
    .getByRole('button', { name: 'Increase player 1 starting life' }).click();
  await expect(announcer(page)).toHaveText('');
});

test('attack calculator shows player names on its life totals', async ({ page }) => {
  await page.getByRole('button', { name: 'Open attack panel for player 2' }).click();
  const attack = page.getByRole('dialog', { name: 'Attack calculation' });
  await expect(attack).toContainText('Brian life');
  await expect(attack).toContainText('Cameron life');
  await expect(attack.getByText('Cameron: 25 life', { exact: true })).toBeAttached();

  await attack.getByRole('button', { name: 'Decrease life for Cameron (player 2)' }).click();
  await expect(attack.getByText('Cameron: 24 life', { exact: true })).toBeAttached();
  await attack.getByRole('button', { name: 'Increase life for Cameron (player 2)' }).click();
  await expect(attack.getByText('Cameron: 25 life', { exact: true })).toBeAttached();
  await expect(attack.getByRole('button', { name: 'Decrease life for Brian (player 1)' })).toBeVisible();
});

test.describe('small phone with long names', () => {
  test.use({ viewport: { width: 320, height: 568 } });

  test('attack calculator keeps long names inside the panel', async ({ page }) => {
    const longName = 'Bartholomew Montgomery-X'; // the 24-character maximum
    await page.getByRole('button', { name: 'Reset', exact: true }).click();
    await page.getByRole('dialog', { name: 'Reset game?' }).getByRole('button', { name: 'New match' }).click();
    const setup = page.getByRole('dialog', { name: 'Game setup' });
    await setup.getByLabel('Player 1 name').fill(longName);
    await setup.getByRole('button', { name: longName, exact: true }).click();

    await page.getByRole('button', { name: 'Open attack panel for player 2' }).click();
    const attack = page.getByRole('dialog', { name: 'Attack calculation' });
    const panel = await attack.boundingBox();
    for (const label of await attack.locator('.mini-label').all()) {
      const box = await label.boundingBox();
      expect(box.x).toBeGreaterThanOrEqual(panel.x - 0.5);
      expect(box.x + box.width).toBeLessThanOrEqual(panel.x + panel.width + 0.5);
    }
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    // Screen readers still get the full name even when the visible label is shortened.
    await expect(attack.getByText(`${longName}: 25 life`, { exact: true })).toBeAttached();
  });
});
