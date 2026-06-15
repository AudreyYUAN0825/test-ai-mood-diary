import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { _electron as electron, expect, test } from '@playwright/test';

function launchEnvironment(userData: string, aiMode: 'success' | 'failure') {
  return Object.fromEntries(
    Object.entries({
      ...process.env,
      MOODINK_E2E: '1',
      MOODINK_E2E_AI_MODE: aiMode,
      MOODINK_USER_DATA_DIR: userData,
    }).filter((entry): entry is [string, string] => typeof entry[1] === 'string'),
  );
}

async function launch(userData: string, aiMode: 'success' | 'failure') {
  return electron.launch({
    args: ['.'],
    cwd: path.resolve('.'),
    env: launchEnvironment(userData, aiMode),
  });
}

test('runs the main journal flow and restores entries after restart', async () => {
  const userData = await mkdtemp(path.join(os.tmpdir(), 'moodink-e2e-'));
  let app = await launch(userData, 'success');
  let page = await app.firstWindow();

  expect(await page.evaluate(() => typeof window.require)).toBe('undefined');
  expect(await page.evaluate(() => typeof window.process)).toBe('undefined');
  expect(
    await page.evaluate(() => Object.keys(window.moodink).sort()),
  ).toEqual(['analysis', 'entries', 'preferences', 'settings']);

  const textarea = page.getByLabel('日记正文（中文）');
  await textarea.fill('今天完成了重要工作，心里感到非常踏实。');
  await page.getByRole('button', { name: '分析情绪' }).click();
  await expect(page.getByText('你正在安稳地向前走')).toBeVisible();
  await expect(page.getByText(/今天完成了重要工作/)).toBeVisible();

  await app.close();
  app = await launch(userData, 'success');
  page = await app.firstWindow();
  await expect(page.getByText(/今天完成了重要工作/)).toBeVisible();
  await page.getByText(/今天完成了重要工作/).click();
  await expect(page.getByRole('dialog')).toContainText(
    '今天完成了重要工作，心里感到非常踏实。',
  );
  await app.close();
  await rm(userData, { recursive: true, force: true });
});

test('supports keyboard analysis and manual fallback after API failure', async () => {
  const userData = await mkdtemp(path.join(os.tmpdir(), 'moodink-e2e-'));
  const app = await launch(userData, 'failure');
  const page = await app.firstWindow();

  await page
    .getByLabel('日记正文（中文）')
    .fill('今天的情绪很复杂，但我愿意慢慢理解它。');
  await page.keyboard.press('Meta+Enter');
  await expect(page.getByRole('alert')).toContainText('模拟的 DeepSeek 服务错误');
  await page.getByRole('button', { name: '改为手动记录' }).click();
  await page.getByRole('button', { name: /感恩/ }).click();
  await page.getByRole('button', { name: '保存这篇日记' }).click();
  await expect(page.getByText(/今天的情绪很复杂/)).toBeVisible();

  await page.getByRole('button', { name: '打开设置' }).click();
  page.on('dialog', async (dialog) => dialog.accept());
  await page.getByRole('button', { name: '清空所有数据' }).click();
  await expect(page.getByText('第一篇还在等你。')).toBeVisible();

  await app.close();
  await rm(userData, { recursive: true, force: true });
});
