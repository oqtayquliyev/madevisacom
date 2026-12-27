// Lists the photos in public/people and public/products so the server can tell which exist without a file system.
// Only writes src/lib/photo-manifest.json when contents actually change to avoid unnecessary watcher rebuild loops.
import fs from 'node:fs';

const target = 'src/lib/photo-manifest.json';
const list = (d) =>
  fs.existsSync(`public/${d}`)
    ? fs.readdirSync(`public/${d}`).filter((f) => !f.startsWith('.')).map((f) => `/${d}/${f}`)
    : [];
const files = [...list('people'), ...list('products')].sort();
const next = JSON.stringify(files, null, 0) + '\n';
const prev = fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : '';
if (prev !== next) {
  fs.writeFileSync(target, next);
}
console.log(`photo-manifest: ${files.length} files`);
