// @vitest-environment node
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { ApiKeyStore } from './key-store';

const directories: string[] = [];

afterEach(async () => {
  await Promise.all(
    directories.splice(0).map((directory) =>
      rm(directory, { recursive: true, force: true }),
    ),
  );
});

describe('ApiKeyStore', () => {
  it('encrypts, reads and removes an API key', async () => {
    const directory = await mkdtemp(path.join(os.tmpdir(), 'moodink-key-'));
    directories.push(directory);
    const store = new ApiKeyStore(directory, {
      isEncryptionAvailable: () => true,
      encryptString: (value) => Buffer.from(value.split('').reverse().join('')),
      decryptString: (value) =>
        value.toString().split('').reverse().join(''),
    });

    await store.save(' sk-secret ');
    await expect(store.has()).resolves.toBe(true);
    await expect(store.read()).resolves.toBe('sk-secret');
    await store.remove();
    await expect(store.has()).resolves.toBe(false);
  });

  it('refuses to save without system encryption', async () => {
    const directory = await mkdtemp(path.join(os.tmpdir(), 'moodink-key-'));
    directories.push(directory);
    const store = new ApiKeyStore(directory, {
      isEncryptionAvailable: () => false,
      encryptString: () => Buffer.alloc(0),
      decryptString: () => '',
    });

    await expect(store.save('secret')).rejects.toThrow('系统安全存储不可用');
  });
});
