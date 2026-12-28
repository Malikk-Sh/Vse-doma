import { build } from 'esbuild';
import { cp, mkdir, readFile, writeFile, readdir } from 'node:fs/promises';
import { createServer } from 'node:http';

// The one-file edition is optional. The web build still downloads only
// the assets used by the current renderer, and streams ambient sound.
const standalone = process.argv.includes('--offline');
const assets = {};
if (standalone) {
  for (const file of await readdir('public')) {
    if (!/\.(webp|mp3)$/.test(file)) continue;
    const type = file.endsWith('.webp') ? 'image/webp' : 'audio/mpeg';
    const bytes = await readFile('public/' + file);
    assets[file] = 'data:' + type + ';base64,' + bytes.toString('base64');
  }
}
const result = await build({
  define: { __BUNDLED_MEDIA__: standalone ? JSON.stringify(assets) : 'null' },
  entryPoints: ['src/main.js'],
  bundle: true,
  format: 'iife',
  target: 'es2020',
  legalComments: 'inline',
  loader: { '.mp3': 'dataurl', '.webp': 'dataurl' },
  minify: true,
  write: false,
});
const js = result.outputFiles[0].text.replaceAll('</script', '<\\/script');
const license = await readFile('node_modules/three/LICENSE', 'utf8');
const html = (await readFile('index.html', 'utf8'))
  .replace('/* web build */ ', standalone ? 'false && ' : '')
  .replace('<!-- script -->', () => '<script>' + js + '</script>')
  .replace('<!-- license -->', () => '<!-- Three.js\n' + license + '-->');
if (standalone) {
  await mkdir('offline', { recursive: true });
  await writeFile('offline/Vse-doma-10.html', html);
  console.log('offline/Vse-doma-10.html • ' + Math.round(Buffer.byteLength(html) / 1024) + ' KiB');
  process.exit(0);
}
await mkdir('dist', { recursive: true });
await cp('public', 'dist', { recursive: true });
await writeFile('dist/index.html', html);
console.log('dist/index.html • ' + Math.round(Buffer.byteLength(html) / 1024) + ' KiB');
if (process.argv.includes('--serve')) {
  const port = Number(process.env.PORT) || 4173;
  const resources = new Map();
  for (const [file, type] of [
    ['game.webmanifest', 'application/manifest+json'],
    ['lighthouse.svg', 'image/svg+xml'],
    ...['port', 'aria', 'sea', 'rain'].map((name) => [name + '.mp3', 'audio/mpeg']),
    ...[
      'cover',
      'portrait',
      'quay',
      'bank',
      'lanes',
      'harbour',
      'ridge',
      'heights',
      'outer',
      'props',
      'west',
      'island',
      'actors',
      'porch',
      'locals',
      'wake',
      'doorstep',
      'boarding',
      'voyage',
      'room',
    ].map((name) => [name + '.webp', 'image/webp']),
    ...[180, 192, 512].map((size) => ['icon-' + size + '.png', 'image/png']),
  ])
    resources.set('/' + file, { type, content: await readFile('dist/' + file) });
  createServer((req, res) => {
    const path = req.url.split('?')[0];
    const asset = resources.get(path);
    if (asset) return res.writeHead(200, { 'Content-Type': asset.type }).end(asset.content);
    if (!['/', '/index.html'].includes(path)) return res.writeHead(404).end();
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }).end(html);
  }).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port));
}
