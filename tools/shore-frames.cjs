// Take selected frames from a real input replay in a development-only bundle.
// Usage: node tools/shore-tour.mjs >tour.json && node tools/shore-frames.cjs [--canvas]
// Optional environment variables: CHROMIUM_PATH, SIZES, SHOTS, OUTPUT, SAMPLES.
const { chromium } = require('playwright');
const { build } = require('esbuild');
const { readFileSync, mkdirSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const assert = require('node:assert/strict');

const canvas = process.argv.includes('--canvas');
const output = process.env.OUTPUT || 'captures';
const pattern = new RegExp(process.env.SHOTS || '.');
const sizes = (process.env.SIZES || '390x844,844x390').split(',');
const film = process.env.FILM;
const rate = Number(process.env.FPS || 30);
const samples = Number(process.env.SAMPLES || 0);
const instructions = JSON.parse(readFileSync(process.env.TOUR || 'tour.json', 'utf8'));
mkdirSync(output, { recursive: true });

const src = readFileSync('src/main.js', 'utf8').replaceAll('requestAnimationFrame(frame);', '');
async function pack() {
  return (
    await build({
      plugins: [
        {
          name: 'count',
          setup(b) {
            b.onLoad({ filter: /\/src\/view\.js$/ }, (args) => ({
              contents: readFileSync(args.path, 'utf8').replace(
                'renderer.render(scene, camera);',
                'renderer.render(scene, camera);window.calls=renderer.info.render.calls;',
              ),
            }));
          },
        },
      ],
      stdin: {
        resolveDir: join(process.cwd(), 'src'),
        contents:
          src +
          `
    import {ShaderChunk} from 'three';
    if(${!!process.env.BOUNDS})ShaderChunk.shadowmap_pars_fragment='#define SHADOW_BOUNDS 1\\n'+ShaderChunk.shadowmap_pars_fragment;
    window.probe = {upper,lower,cut,
      still(g) {
       view.render(g,false,g.time,1,null,1/60);
       return document.querySelector('#world').toDataURL('image/jpeg',.91).split(',')[1];
      },
      get ready(){return !view.loading;},
      start, get game(){return game;},
      show(g) {
        game = Object.assign(new Harbour(), structuredClone(g));
        elapsed = g.time;
        stage();
        frame(10);
      },
      draw(t) { view.render(game, false, t, 1, photos.print); }
    };`,
      },
      bundle: true,
      write: false,
      loader: { '.mp3': 'dataurl', '.webp': 'dataurl' },
    })
  ).outputFiles[0].text;
}

function record({ instructions }) {
  window.frames12 = instructions.frames;
  window.filmRoll = instructions.roll;
  return Object.keys(frames12);
}
(async () => {
  const script = await pack();
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: canvas ? ['--disable-webgl', '--disable-gpu'] : ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 } });
    page.setDefaultTimeout(180000);
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (m) => {
      if (m.text().includes('Shader Error')) errors.push(m.text());
    });
    const markup = readFileSync('index.html', 'utf8').replace(
      '<!-- script -->',
      '<script src="/game.js"></script>',
    );
    await page.route('http://game.test/**', (route) => {
      const file = new URL(route.request().url()).pathname.slice(1);
      if (!file) return route.fulfill({ contentType: 'text/html', body: markup });
      if (file === 'game.js') return route.fulfill({ contentType: 'text/javascript', body: script });
      if (!/^[a-z0-9.-]+$/.test(file)) return route.abort();
      return route.fulfill({ path: 'public/' + file });
    });
    await page.goto('http://game.test/');
    await page.waitForFunction(() => window.probe?.ready, null, { timeout: 180000 });
    const isGL = await page.evaluate(() => {
      probe.start();
      return !!document.querySelector('#world').getContext('webgl2');
    });
    assert.equal(isGL, !canvas);
    if (samples && isGL)
      console.log(
        'Renderer',
        await page.evaluate(() => {
          const gl = document.getElementById('world').getContext('webgl2');
          const info = gl.getExtension('WEBGL_debug_renderer_info');
          return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
        }),
      );
    const names = await page.evaluate(record, { instructions });
    console.log('win', names.filter((n) => pattern.test(n)).join(', '));
    if (process.env.CLEAN)
      await page.addStyleTag({
        content:
          'body *:not(#world):not(:has(#world)){visibility:hidden!important} #world{visibility:visible!important}',
      });
    if (process.env.CLEAN && !samples) await page.evaluate(() => (window.quick = true));
    for (const size of sizes) {
      const [width, height] = size.split('x').map(Number);
      await page.setViewportSize({ width, height });
      if (film) {
        const { spawn } = require('node:child_process');
        const { once } = require('node:events');
        const file = join(output, (canvas ? 'canvas' : 'gl') + '-' + film + '-' + size + '-' + rate + '.mp4');
        const encoder = spawn(
          'ffmpeg',
          [
            '-hide_banner',
            '-loglevel',
            'error',
            '-y',
            '-f',
            'image2pipe',
            '-framerate',
            String(rate),
            '-vcodec',
            'mjpeg',
            '-i',
            '-',
            '-pix_fmt',
            'yuv420p',
            '-c:v',
            'libx264',
            '-threads',
            '2',
            '-preset',
            'veryfast',
            '-crf',
            '17',
            '-movflags',
            '+faststart',
            file,
          ],
          { stdio: ['pipe', 'ignore', 'inherit'] },
        );
        const closed = once(encoder, 'close');
        const first = Math.round(Number(process.env.FROM || 0) * rate);
        const total = Math.min(
          await page.evaluate(() => filmRoll.length),
          Math.round(Number(process.env.TO || 90) * rate),
        );
        for (let i = first; i < total; i += 8) {
          if (i % 40 === 0) console.log(i + '/' + total);
          if (process.env.HUD) {
            for (let k = i; k < Math.min(total, i + 8); k++) {
              await page.evaluate((k) => probe.show(filmRoll[k]), k);
              if (!encoder.stdin.write(await page.screenshot({ type: 'jpeg', quality: 90 })))
                await once(encoder.stdin, 'drain');
            }
            continue;
          }
          const batch = await page.evaluate(
            (i) =>
              filmRoll
                .slice(i, i + 8)
                .map((g) => probe.still(Object.assign(new probe.game.constructor(), g))),
            i,
          );
          for (const jpeg of batch.slice(0, total - i))
            if (!encoder.stdin.write(Buffer.from(jpeg, 'base64'))) await once(encoder.stdin, 'drain');
        }
        encoder.stdin.end();
        assert.equal((await closed)[0], 0);
        console.log(file, total);
        continue;
      }
      for (const name of names.filter((n) => pattern.test(n))) {
        const stats = await page.evaluate(
          ({ name, samples }) => {
            if (!window.quick) probe.show(frames12[name]);
            const el = document.getElementById('world'),
              gl = el.getContext('webgl2'),
              times = [];
            for (let i = -2; samples && i < samples; i++) {
              const start = performance.now();
              probe.draw(probe.game.time + i / 60);
              if (gl) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
              else el.getContext('2d').getImageData(0, 0, 1, 1);
              if (i >= 0) times.push(+(performance.now() - start).toFixed(2));
            }
            return { times, calls: samples ? window.calls : undefined };
          },
          { name, samples },
        );
        console.log(JSON.stringify({ name, size, stats }));
        if (samples && process.env.STATS_ONLY) continue;
        if (process.env.CLEAN && !samples) {
          const jpg = await page.evaluate(
            (name) => probe.still(Object.assign(new probe.game.constructor(), frames12[name])),
            name,
          );
          writeFileSync(
            join(output, (canvas ? 'canvas' : 'gl') + '-' + size + '-' + name + '.jpg'),
            Buffer.from(jpg, 'base64'),
          );
          continue;
        }
        await page.screenshot({
          path: join(output, (canvas ? 'canvas' : 'gl') + '-' + size + '-' + name + '.jpg'),
          quality: 94,
          animations: 'disabled',
        });
      }
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
