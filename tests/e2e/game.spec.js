import { test, expect } from '@playwright/test';
import { setupDialog, life, startGame } from './helpers.js';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('sets up names, starting health and first player, then starts the round timer', async ({ page }) => {
  const setup = setupDialog(page);
  await expect(setup.getByRole('heading', { name: 'Ready to battle?' })).toBeVisible();
  await setup.getByRole('button', { name: 'Increase player 1 starting life' }).click();
  await setup.getByRole('button', { name: 'Increase player 1 starting life' }).click();
  await setup.getByRole('button', { name: 'Decrease player 2 starting life' }).click();

  await startGame(page, { first: 2 });

  await expect(life(page, 1)).toHaveText('27');
  await expect(life(page, 2)).toHaveText('24');
  await expect(page.getByRole('button', { name: 'Open attack panel for player 1' })).toHaveText('Brian');
  await expect(page.getByRole('button', { name: 'Open attack panel for player 2' })).toHaveText('Cameron');
  // Only the chosen player is marked as going first.
  await expect(page.locator('.player', { hasText: 'Cameron' }).getByText('Goes first')).toBeVisible();
  await expect(page.locator('.player', { hasText: 'Brian' }).getByText('Goes first')).toHaveCount(0);
  await expect(page.getByRole('timer', { name: 'Round time remaining' }).first()).toHaveText(/^(50:00|49:[0-5]\d)$/);
  await expect(page.getByRole('button', { name: 'Pause timer' }).first()).toBeVisible();
});

test('changes life, lists it in history, and undoes the latest change', async ({ page }) => {
  await startGame(page);
  const undo = page.getByRole('button', { name: 'Undo', exact: true });
  await expect(undo).toBeDisabled();

  // Life can't go above starting health, and an ineffective tap isn't recorded.
  await page.getByRole('button', { name: 'Increase player 1 life' }).click();
  await expect(life(page, 1)).toHaveText('25');
  await expect(undo).toBeDisabled();

  await page.getByRole('button', { name: 'Decrease player 2 life' }).click();
  await page.getByRole('button', { name: 'Decrease player 2 life' }).click();
  await page.getByRole('button', { name: 'Decrease player 1 life' }).click();
  await page.getByRole('button', { name: 'Increase player 1 life' }).click();
  await expect(life(page, 2)).toHaveText('23');
  await expect(life(page, 1)).toHaveText('25');

  await page.getByRole('button', { name: 'History' }).click();
  const history = page.getByRole('dialog', { name: 'Health history' });
  const entries = history.getByRole('listitem');
  await expect(entries).toHaveCount(4);
  // Newest first.
  await expect(entries.first()).toContainText('Brian');
  await expect(entries.first()).toContainText('24 → 25');
  await expect(entries.last()).toContainText('Cameron');
  await expect(entries.last()).toContainText('25 → 24');
  await history.getByRole('button', { name: 'Close' }).click();

  await undo.click();
  await expect(life(page, 1)).toHaveText('24');
  await undo.click();
  await expect(life(page, 1)).toHaveText('25');
  await expect(life(page, 2)).toHaveText('23');
});

test('attack calculator applies no, half and full block damage including Throw', async ({ page }) => {
  await startGame(page);
  const attack = page.getByRole('dialog', { name: 'Attack calculation' });

  // Damage 4 → 6: no block deals 6, half block deals half rounded up (3), full block deals 0.
  await page.getByRole('button', { name: 'Open attack panel for player 2' }).click();
  await expect(attack.getByText('Apply damage to Cameron')).toBeVisible();
  await attack.getByRole('button', { name: 'Increase Damage' }).click();
  await attack.getByRole('button', { name: 'Increase Damage' }).click();
  await attack.getByRole('button', { name: 'LOW' }).click();
  await expect(attack.getByRole('button', { name: 'LOW' })).toHaveAttribute('aria-pressed', 'true');
  await expect(attack.getByRole('button', { name: 'No block: apply 6 damage' })).toBeVisible();
  await expect(attack.getByRole('button', { name: 'Full block: apply 0 damage' })).toBeVisible();
  await attack.getByRole('button', { name: 'Half block: apply 3 damage' }).click();
  await expect(attack).toBeHidden();
  await expect(life(page, 2)).toHaveText('22');

  // The panel resets to damage 4 when reopened. Throw: a full block of 5 still deals 3.
  await page.getByRole('button', { name: 'Open attack panel for player 2' }).click();
  await expect(attack.getByRole('button', { name: 'No block: apply 4 damage' })).toBeVisible();
  await attack.getByRole('button', { name: 'Increase Damage' }).click();
  await attack.getByRole('checkbox', { name: /Throw attack/ }).check();
  await attack.getByRole('button', { name: 'Full block: apply 3 damage' }).click();
  await expect(life(page, 2)).toHaveText('19');
});

test('closing the attack calculator changes nothing', async ({ page }) => {
  await startGame(page);
  const attack = page.getByRole('dialog', { name: 'Attack calculation' });
  await page.getByRole('button', { name: 'Open attack panel for player 1' }).click();
  await attack.getByRole('button', { name: 'Close Attack' }).click();
  await expect(attack).toBeHidden();
  await page.getByRole('button', { name: 'Open attack panel for player 1' }).click();
  await page.keyboard.press('Escape');
  await expect(attack).toBeHidden();
  await expect(life(page, 1)).toHaveText('25');
  await expect(page.getByRole('button', { name: 'Undo', exact: true })).toBeDisabled();
});

test('keeps names, life totals and undo history after a reload', async ({ page }) => {
  await startGame(page, { p1: 'Ada', p2: 'Grace' });
  await page.getByRole('button', { name: 'Decrease player 1 life' }).click();
  await page.getByRole('button', { name: 'Decrease player 1 life' }).click();

  await page.reload();

  await expect(setupDialog(page)).toBeHidden();
  await expect(life(page, 1)).toHaveText('23');
  await expect(page.getByRole('button', { name: 'Open attack panel for player 1' })).toHaveText('Ada');
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(life(page, 1)).toHaveText('24');
});

test('rolling D20s lets the higher roll choose to go first or second', async ({ page }) => {
  const setup = setupDialog(page);
  await setup.getByLabel('Player 1 name').fill('Brian');
  await setup.getByLabel('Player 2 name').fill('Cameron');
  // Script the next two dice right before rolling: 0.8 → 17 for player 1, 0.2 → 5 for player 2.
  await page.evaluate(() => {
    const rolls = [0.8, 0.2];
    const random = Math.random;
    Math.random = () => (rolls.length ? rolls.shift() : random());
  });
  await setup.getByRole('button', { name: /ROLL D20s/ }).click();

  await expect(setup.getByRole('status')).toHaveText('Brian rolled 17. Cameron rolled 5. Brian chooses first or second.');
  await setup.getByRole('button', { name: 'Go second' }).click();
  await expect(setup).toBeHidden();
  await expect(page.locator('.player', { hasText: 'Cameron' }).getByText('Goes first')).toBeVisible();
});
