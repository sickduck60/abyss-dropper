import fs from 'node:fs';
import path from 'node:path';
import archiver from 'archiver';

const rootDir = process.cwd();
const distDir = path.join(rootDir, 'dist');
const outZip = path.join(rootDir, 'abyss-dropper-playable.zip');

if (!fs.existsSync(path.join(distDir, 'index.html'))) {
  console.error('Error: dist/index.html not found. Run "npm run build" first.');
  process.exit(1);
}

const output = fs.createWriteStream(outZip);
const archive = archiver('zip', { zlib: { level: 9 } });

output.on('close', () => {
  const bytes = archive.pointer();
  const mb = (bytes / (1024 * 1024)).toFixed(2);
  console.log(`Packaged ${outZip} (${mb} MiB, ${bytes} bytes)`);
});

archive.on('error', (err) => {
  console.error('Archive error:', err);
  process.exit(1);
});

archive.pipe(output);
archive.directory(distDir, false);
await archive.finalize();
