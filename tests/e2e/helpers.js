import { expect } from '@playwright/test';

export const setupDialog = page => page.getByRole('dialog', { name: 'Game setup' });
export const resultDialog = page => page.getByRole('dialog', { name: 'Game result' });

/** The big life number shown for a player on the game screen. */
export const life = (page, player) => page.locator('.player')
  .filter({ has: page.getByRole('button', { name: `Open attack panel for player ${player}` }) })
  .locator('.life-total');

/** Enter names on the setup screen and pick who goes first. */
export async function startGame(page, { p1 = 'Brian', p2 = 'Cameron', first = 1 } = {}) {
  const setup = setupDialog(page);
  await expect(setup).toBeVisible();
  await setup.getByLabel('Player 1 name').fill(p1);
  await setup.getByLabel('Player 2 name').fill(p2);
  await setup.getByRole('button', { name: first === 1 ? p1 : p2, exact: true }).click();
  await expect(setup).toBeHidden();
}

/** Bring a player to 0 life with the attack calculator (unblocked hit). */
export async function knockOut(page, player) {
  const current = Number(await life(page, player).textContent());
  await page.getByRole('button', { name: `Open attack panel for player ${player}` }).click();
  const attack = page.getByRole('dialog', { name: 'Attack calculation' });
  // Damage starts at 4; move it to the target's current life.
  for (let damage = 4; damage < current; damage++) await attack.getByRole('button', { name: 'Increase Damage' }).click();
  for (let damage = 4; damage > current; damage--) await attack.getByRole('button', { name: 'Decrease Damage' }).click();
  await attack.getByRole('button', { name: `No block: apply ${current} damage` }).click();
}
