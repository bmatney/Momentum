import { test, expect } from '@playwright/test';
import { setupDialog, resultDialog, life, startGame, knockOut } from './helpers.js';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('plays a best-of-three match to the end and starts a new one', async ({ page }) => {
  await startGame(page);

  // Game 1: Cameron is knocked out.
  await knockOut(page, 2);
  const result = resultDialog(page);
  await expect(result.getByRole('heading', { name: 'Brian wins the game!' })).toBeVisible();
  await expect(result).toContainText('P1 1 – 0 P2');
  await result.getByRole('button', { name: 'Next game' }).click();

  // Next game returns to setup with the record carried over and health restored.
  await expect(setupDialog(page)).toContainText('P1 1 – 0 P2');
  await setupDialog(page).getByRole('button', { name: 'Cameron', exact: true }).click();
  await expect(life(page, 2)).toHaveText('25');

  // Game 2: Brian wins again and takes the match.
  await knockOut(page, 2);
  await expect(result.getByRole('heading', { name: 'Brian wins the match!' })).toBeVisible();
  await expect(result).toContainText('P1 2 – 0 P2');
  await result.getByRole('button', { name: 'New match' }).click();

  await expect(setupDialog(page)).toContainText('P1 0 – 0 P2');
  // Names are kept for the new match.
  await expect(setupDialog(page).getByLabel('Player 1 name')).toHaveValue('Brian');
});

test('a winning hit can be undone from the result screen', async ({ page }) => {
  await startGame(page);
  await knockOut(page, 1);
  const result = resultDialog(page);
  await expect(result.getByRole('heading', { name: 'Cameron wins the game!' })).toBeVisible();
  await result.getByRole('button', { name: 'Undo Last Change' }).click();
  await expect(result).toBeHidden();
  await expect(life(page, 1)).toHaveText('25');
});

test('records a concession from the match panel', async ({ page }) => {
  await startGame(page);
  await page.getByRole('button', { name: 'Match', exact: true }).click();
  const panel = page.getByRole('dialog', { name: 'Match record' });
  await panel.getByLabel('Game result').selectOption({ label: 'Cameron wins' });
  await panel.getByRole('button', { name: 'Confirm game result' }).click();
  await expect(resultDialog(page).getByRole('heading', { name: 'Cameron wins the game!' })).toBeVisible();
  await expect(resultDialog(page)).toContainText('P1 0 – 1 P2');
});

test('rejects an impossible corrected record', async ({ page }) => {
  await startGame(page);
  await page.getByRole('button', { name: 'Match', exact: true }).click();
  const panel = page.getByRole('dialog', { name: 'Match record' });
  await panel.getByLabel('Brian previous wins').selectOption('2');
  await panel.getByLabel('Cameron previous wins').selectOption('2');
  await panel.getByRole('button', { name: 'Save corrected record' }).click();
  await expect(panel.getByRole('alert')).toHaveText(/Only one player can reach two wins/);
  await expect(panel).toBeVisible();
});

test('restart game keeps the record; new match clears it', async ({ page }) => {
  await startGame(page);
  await knockOut(page, 2);
  await resultDialog(page).getByRole('button', { name: 'Next game' }).click();
  await setupDialog(page).getByRole('button', { name: 'Brian', exact: true }).click();
  await page.getByRole('button', { name: 'Decrease player 1 life' }).click();

  const reset = page.getByRole('dialog', { name: 'Reset game?' });
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await reset.getByRole('button', { name: 'Cancel' }).click();
  await expect(reset).toBeHidden();
  await expect(life(page, 1)).toHaveText('24');

  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await reset.getByRole('button', { name: 'Restart game' }).click();
  await expect(setupDialog(page)).toContainText('P1 1 – 0 P2');

  await setupDialog(page).getByRole('button', { name: 'Brian', exact: true }).click();
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await reset.getByRole('button', { name: 'New match' }).click();
  await expect(setupDialog(page)).toContainText('P1 0 – 0 P2');
});
