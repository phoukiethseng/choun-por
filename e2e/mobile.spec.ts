import { expect, test } from '@playwright/test';

test('creates a preset poster, edits content and returns to the library', async ({ page }) => {
  await page.goto('/?ui=mobile');
  await expect(page.getByText('1 of 24 slots')).toBeVisible();

  await page.getByRole('button', { name: 'New poster' }).click();
  const dialog = page.getByRole('dialog', { name: 'Start with a preset' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Create poster' }).first().click();

  await expect(page.getByRole('button', { name: 'All posters' })).toBeVisible();
  await page.locator('.m-dock').getByRole('button', { name: 'Content' }).click();
  const opening = page.getByPlaceholder('សារលិខិតអបអរសាទរ');
  await expect(opening).toBeVisible();
  await opening.fill('Mobile E2E opening');
  await expect(opening).toHaveValue('Mobile E2E opening');

  await page.getByRole('button', { name: 'All posters' }).click();
  await expect(page.locator('.m-card')).toHaveCount(2);
  await page.locator('.m-card.is-current .m-card__open').click();
  await page.locator('.m-dock').getByRole('button', { name: 'Content' }).click();
  await expect(page.getByPlaceholder('សារលិខិតអបអរសាទរ')).toHaveValue('Mobile E2E opening');
});
