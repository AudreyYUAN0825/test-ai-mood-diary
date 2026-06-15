// @vitest-environment node
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

describe('Electron main entry', () => {
  it('loads the Forge Vite preload bundle from the build directory', async () => {
    const source = await readFile(
      path.join(process.cwd(), 'src/main/main.ts'),
      'utf8',
    );

    expect(source).toContain("preload: path.join(__dirname, 'preload.js')");
    expect(source).not.toContain('MAIN_WINDOW_PRELOAD_VITE_ENTRY');
  });
});
