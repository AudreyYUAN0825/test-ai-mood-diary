import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const root = process.cwd();
const source = path.join(root, 'assets', 'icon.svg');
const output = path.join(root, 'assets', 'icon.icns');

const sizes = [
  [16, 'icp4'],
  [32, 'icp5'],
  [64, 'icp6'],
  [128, 'ic07'],
  [256, 'ic08'],
  [512, 'ic09'],
  [1024, 'ic10'],
];

const chunks = [];
for (const [size, type] of sizes) {
  const png = await sharp(source)
    .resize(size, size)
    .withIccProfile('srgb')
    .png()
    .toBuffer();
  const chunk = Buffer.alloc(8 + png.length);
  chunk.write(type, 0, 4, 'ascii');
  chunk.writeUInt32BE(chunk.length, 4);
  png.copy(chunk, 8);
  chunks.push(chunk);
}

const header = Buffer.alloc(8);
header.write('icns', 0, 4, 'ascii');
header.writeUInt32BE(8 + chunks.reduce((total, chunk) => total + chunk.length, 0), 4);
await writeFile(output, Buffer.concat([header, ...chunks]));

// Read back once so truncated writes fail during asset generation, not packaging.
await readFile(output);
console.log(`Generated ${path.relative(root, output)}`);
