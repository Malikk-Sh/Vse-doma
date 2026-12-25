import { build } from 'esbuild';
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';

const result = await build({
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
  .replace('<!-- script -->', () => '<script>' + js + '</script>')
  .replace('<!-- license -->', () => '<!-- Three.js\n' + license + '-->');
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
      'harbour',
      'outer',
      'props',
      'west',
      'island',
      'actors',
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
