import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

async function storedPosterName(page: Page) {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('chounpor-wishing-studio', 1);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      const value = await new Promise<{ instances?: Array<{ name?: string }> } | undefined>((resolve, reject) => {
        const request = db.transaction('kv', 'readonly').objectStore('kv').get('workspace');
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      return value?.instances?.[0]?.name ?? null;
    } finally {
      db.close();
    }
  });
}

test('library loads and creates a poster from a preset', async ({ page }) => {
  await page.goto('/?ui=desktop');
  await expect(page.getByRole('heading', { name: 'Your posters' })).toBeVisible();
  await expect(page.locator('.poster-card')).toHaveCount(1);
  await expect(page.locator('.poster-card__name')).toHaveText('Poster 1');

  await page.getByRole('button', { name: 'More actions' }).click();
  await page.getByRole('menuitem', { name: 'Start with a preset' }).click();

  const dialog = page.getByRole('dialog', { name: 'Start with a preset' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Create poster' }).first().click();

  await expect(page.getByRole('complementary', { name: 'Poster editor' })).toBeVisible();
  await expect(page.getByRole('status')).toContainText('Created');
  await page.locator('.siderail').getByRole('button', { name: 'Posters' }).click();
  await expect(page.locator('.poster-card')).toHaveCount(2);
});

test('edits persist after reload', async ({ page }) => {
  await page.goto('/?ui=desktop');
  await page.getByRole('button', { name: 'Edit Poster 1' }).click();

  const opening = page.getByPlaceholder('សារលិខិតអបអរសាទរ');
  await expect(opening).toBeVisible();
  await opening.fill('E2E persisted opening');
  await expect(page.locator('.save-state')).toContainText('Saved', { timeout: 10_000 });

  await page.locator('.siderail').getByRole('button', { name: 'Posters' }).click();
  await page.getByRole('button', { name: 'Rename Poster 1' }).click();
  const rename = page.getByRole('textbox', { name: 'Poster name' });
  await rename.fill('E2E Poster');
  await rename.press('Enter');
  await expect(page.locator('.poster-card__name')).toHaveText('E2E Poster');
  await expect.poll(() => storedPosterName(page), { timeout: 10_000 }).toBe('E2E Poster');

  await page.reload();
  await expect(page.locator('.poster-card__name')).toHaveText('E2E Poster', { timeout: 10_000 });
  await page.getByRole('button', { name: 'Edit E2E Poster' }).click();
  await expect(page.getByPlaceholder('សារលិខិតអបអរសាទរ')).toHaveValue('E2E persisted opening');
});

test('exports a project backup and a PNG poster', async ({ page }) => {
  await page.goto('/?ui=desktop');

  await page.getByRole('button', { name: 'More actions' }).click();
  const [backupDownload] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('menuitem', { name: 'Export project' }).click(),
  ]);
  expect(backupDownload.suggestedFilename()).toMatch(/^chounpor-project-\d{4}-\d{2}-\d{2}\.json$/);
  const backupPath = await backupDownload.path();
  const backup = JSON.parse(readFileSync(backupPath, 'utf8'));
  expect(backup.app).toBe('chounpor');
  expect(backup.instances).toHaveLength(1);
  expect(backup.instances[0].name).toBe('Poster 1');

  await page.getByRole('button', { name: 'Edit Poster 1' }).click();
  const [imageDownload] = await Promise.all([
    page.waitForEvent('download', { timeout: 60_000 }),
    page.getByRole('button', { name: 'Export image' }).click(),
  ]);
  expect(imageDownload.suggestedFilename()).toMatch(/^chounpor-.*\.png$/);
  const imagePath = await imageDownload.path();
  const png = readFileSync(imagePath);
  expect(Array.from(png.subarray(0, 8))).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
});
