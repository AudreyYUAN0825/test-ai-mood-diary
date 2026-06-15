// @vitest-environment node
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { JournalStore, normalizePersistedData } from './storage';

const directories: string[] = [];

async function tempDirectory() {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'moodink-store-'));
  directories.push(directory);
  return directory;
}

afterEach(async () => {
  await Promise.all(
    directories.splice(0).map((directory) =>
      rm(directory, { recursive: true, force: true }),
    ),
  );
});

const emotion = {
  label: '平静' as const,
  intensity: 3,
  insight: '此刻很安稳',
  keywords: ['安稳', '此刻', '呼吸'],
};

describe('JournalStore', () => {
  it('persists entries and preferences in sorted order', async () => {
    const directory = await tempDirectory();
    const times = [
      new Date(2026, 5, 15, 8, 30),
      new Date(2026, 5, 15, 9, 30),
    ];
    const store = new JournalStore(directory, () => times.shift()!);
    await store.createEntry({
      content: '第一篇日记内容足够长',
      language: 'zh',
      emotion,
    });
    await store.createEntry({
      content: '第二篇日记内容也足够长',
      language: 'zh',
      emotion,
    });
    await store.savePreferences({ draft: '未完成草稿', inputLanguage: 'en' });

    const reloaded = new JournalStore(directory);
    const entries = await reloaded.listEntries();
    expect(entries.map((entry) => entry.content)).toEqual([
      '第二篇日记内容也足够长',
      '第一篇日记内容足够长',
    ]);
    await expect(reloaded.loadPreferences()).resolves.toEqual({
      draft: '未完成草稿',
      inputLanguage: 'en',
    });

    const disk = JSON.parse(
      await readFile(path.join(directory, 'moodink-data.json'), 'utf8'),
    );
    expect(disk.version).toBe(1);
  });

  it('preserves a corrupt file and recovers defaults', async () => {
    const directory = await tempDirectory();
    await writeFile(path.join(directory, 'moodink-data.json'), '{broken');
    const store = new JournalStore(directory);

    await expect(store.listEntries()).resolves.toEqual([]);
    const files = await readdir(directory);
    expect(
      files.some((file) => file.startsWith('moodink-data.json.corrupt-')),
    ).toBe(true);
    expect(files).toContain('moodink-data.json');
  });

  it('normalizes unsupported persisted values', () => {
    expect(
      normalizePersistedData({
        entries: [{ id: 'bad' }],
        preferences: { draft: 5, inputLanguage: 'fr' },
      }),
    ).toEqual({
      version: 1,
      entries: [],
      preferences: { draft: '', inputLanguage: 'zh' },
    });
  });
});
