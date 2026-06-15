import { execFile } from 'node:child_process';
import { cp, mkdir, rm, symlink } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const root = process.cwd();
const appPath = path.join(root, 'out', 'MoodInk-darwin-arm64', 'MoodInk.app');
const outputDirectory = path.join(root, 'out', 'make', 'dmg', 'darwin', 'arm64');
const stagingDirectory = path.join(root, 'out', '.dmg-staging');
const outputPath = path.join(outputDirectory, 'MoodInk-1.0.0-arm64.dmg');

await rm(stagingDirectory, { recursive: true, force: true });
await mkdir(stagingDirectory, { recursive: true });
await mkdir(outputDirectory, { recursive: true });

try {
  await cp(appPath, path.join(stagingDirectory, 'MoodInk.app'), {
    recursive: true,
    preserveTimestamps: true,
  });
  await symlink('/Applications', path.join(stagingDirectory, 'Applications'));
  await execFileAsync('hdiutil', [
    'create',
    '-volname',
    'MoodInk',
    '-srcfolder',
    stagingDirectory,
    '-ov',
    '-format',
    'UDZO',
    outputPath,
  ]);
  console.log(`Generated ${path.relative(root, outputPath)}`);
} finally {
  await rm(stagingDirectory, { recursive: true, force: true });
}
