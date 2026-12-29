// Take selected frames from a real input replay in a development-only bundle.
// Usage: node tools/frames.cjs [--canvas] [--stories] [--bump] [--flight]
// Optional environment variables: CHROMIUM_PATH, SIZES, SHOTS, OUTPUT, SAMPLES.
const { chromium } = require('playwright');
const { buildSync } = require('esbuild');
const { execFileSync } = require('node:child_process');
const { readFileSync, mkdirSync } = require('node:fs');
const { join } = require('node:path');
const assert = require('node:assert/strict');

const canvas = process.argv.includes('--canvas');
const stories = process.argv.includes('--stories');
const bump = process.argv.includes('--bump');
const output = process.env.OUTPUT || 'captures';
const pattern = new RegExp(process.env.SHOTS || '.');
const sizes = (process.env.SIZES || '390x844,844x390').split(',');
const film = process.env.FILM;
const rate = Number(process.env.FPS || 30);
const samples = Number(process.env.SAMPLES || 0);
const instructions = JSON.parse(
  execFileSync(process.execPath, [
    'tools/route-11.mjs',
    '--tape',
    ...(process.argv.includes('--flight') ? ['--flight'] : []),
    ...(process.argv.includes('--tram') ? ['--tram'] : []),
    ...(stories ? ['--stories'] : []),
  ]),
);
mkdirSync(output, { recursive: true });

const src = readFileSync('src/main.js', 'utf8').replaceAll('requestAnimationFrame(frame);', '');
const script = buildSync({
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
        game = Object.assign(new Harbour(), g);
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
}).outputFiles[0].text;

function record({ instructions, bump, stories, film, rate }) {
  const filmRoll = (window.filmRoll = []);
  let tick = 0;
  function expose(g) {
    if (tick++ % (60 / rate) === 0) filmRoll.push(structuredClone(g));
  }
  const { game: g } = probe,
    frames = {};
  const register = (name, condition) => {
    if (condition && !frames[name]) frames[name] = structuredClone(g);
  };
  // Fork the input replay at the two trumpets. The canonical run must
  // still be completable without stopping, looking or choosing a route.
  const survey = (job, name) => {
    if (
      frames[name] ||
      g.phase !== 'port' ||
      Math.abs(g.dog.x - (job === 2 ? 25.52 : 29.48)) > 0.061 ||
      g.dog.z < -16 ||
      g.dog.z > -13
    )
      return;
    const fork = Object.assign(new g.constructor(), structuredClone(g));
    fork.bark();
    if (fork.port.survey?.job !== job) throw Error('Missed trumpet ' + name);
    for (let i = 0; i < 61; i++) fork.tick();
    frames[name] = structuredClone(fork);
    fork.bark();
    for (let i = 0; i < 25; i++) fork.tick();
    frames[name + 'pin'] = structuredClone(fork);
  };
  let collision = false,
    landedAt;
  function step(x = 0, z = 0, bark = false) {
    if (bark) g.bark();
    g.tick(x, z);
    g.events.length = 0;
    const { phase: p, age: a, dog: d, folk: f, port, houses } = g;
    if (
      (film === 'flight' && p === 'signal') ||
      (film === 'market' && ((p === 'call' && d.x > -9) || p === 'return' || (p === 'herd' && a < 0.31)))
    )
      expose(g);
    if (
      film === 'sail' &&
      p === 'port' &&
      port.finished.every(Boolean) &&
      d.z < 4 &&
      d.x < 25 &&
      (f.letter < 5 || g.time - f.mark < 2.86)
    )
      expose(g);
    const y = port.yard;
    const flight = port.flight;
    if (film === 'birds' && p === 'port') {
      if (flight.won && flight.phase === 'rest') landedAt ??= g.time;
      if (flight.phase !== 'rest' || (landedAt != null && g.time - landedAt < 0.96)) expose(g);
    }
    register('shoal', p === 'port' && d.x > 33.2 && d.z > 15 && !port.finished[3]);
    register(
      'island',
      p === 'port' && port.chicks.filter((c) => c.found).length === 2 && d.x > 37.6 && !port.finished[3],
    );
    register(
      'family',
      p === 'port' && port.finished[3] && g.time - port.stamp > 0.48 && d.x > 39 && d.z > 15,
    );
    register('draw', flight?.phase === 'drawing' && d.x > 46);
    register('tip', flight?.phase === 'drawing' && d.x >= 50.6 && d.z >= 19.62);
    register('flight', flight?.phase === 'soaring' && flight.age > flight.duration * 0.48);
    register('caught', flight?.phase === 'perch' && flight.age > 0.7);
    register('returning', flight?.phase === 'return' && flight.age > 1.04);
    register('morning', p === 'wake' && a > 3.32);
    register('start', p === 'call' && a > 0.24);
    register('hat', p === 'call' && d.x > -7.78);
    register('steal', p === 'call' && d.x > -6.34);
    register('chase', p === 'call' && d.x > -3.39);
    register('catch', p === 'return' && a > 0.26);
    register('fix', p === 'return' && a > 0.49);
    register('wipe', p === 'wake' && a > 0.74);
    register('photo', g.card?.type === 'print' && g.card.age > 0.36);
    register('bakery', p === 'call' && d.x > -3.6);
    register('rise', p === 'return' && g.bakery.shut != null && g.time - g.bakery.shut > 0.51);
    register('boots', p === 'herd' && a > 0.24);
    register('paper', houses[0].mode === 'bump' && houses[0].age > 0.85);
    register('bow', houses[0].mode === 'bump' && houses[0].age > 1.31);
    register('fly', p === 'signal' && a > 3.14);
    register('fork', p === 'port' && d.x > -14);
    register('bridge', p === 'port' && d.x > -1);
    register('shed', p === 'port' && d.x > 6.9);
    register('river', p === 'port' && d.x > 10.5);
    register('look', p === 'port' && d.x > -8);
    register('stone', p === 'call' && d.x > -19.75);
    register('rope', p === 'port' && d.x > -11.59);
    register('bay', p === 'signal' && a >= 4.267);
    register('fish', p === 'port' && d.x > 16);
    register('garden', p === 'port' && d.x > -3.6);
    register('snatch', p === 'call' && d.x > -5.55);
    const north = p === 'port' && d.z < 1;
    register('foot', north && d.x < 18);
    register('up', north && d.z < -3.2);
    register('ramp', north && d.z < -5.95);
    register('crest', north && d.z < -8.78);
    register('high', north && d.z < -10.52);
    survey(2, 'dockview');
    survey(3, 'nestview');
    register('ridge', north && d.z < -13 && d.x > 27.3);
    register('right', north && d.x > 37 && d.z > -10 && port.finished[1]);
    register('down', north && d.x > 37 && d.z > -6 && port.finished[1]);
    register('landing', north && d.x > 37 && d.z > -2.29 && port.finished[1]);
    const tram = port.tram;
    register('trail', d.z < -18.3 && Math.abs(d.x - 27.5) < 1.6);
    register('tram', d.z < -23.65 && Math.abs(d.x - 27.5) < 1.6);
    register('pad', d.z < -25.45 && d.x < 26.1 && tram.stop === 1);
    register('ride', tram.dest === 0 && tram.x < 20);
    register('street', tram.stop === 0 && d.z < -27.8);
    register('kitchen', tram.stop === 0 && d.z < -31 && tram.age > 4);
    register('depot', tram.stop === 2 && d.z < -32.45);
    register('driver', tram.story === 'called' && tram.age > 1.17);
    register('pax', tram.story === 'aboard' && tram.dest === 1 && d.x < 34);
    register('home', tram.story === 'homebound' && tram.age > 1.68);
    register('tea', tram.story === 'tea' && tram.age > 1.22);
    register('steps', tram.story === 'moving' && tram.age > 0.92);
    register('ticket', tram.story === 'safe' && tram.age > 0.91);
    register('mill', p === 'port' && d.z < -13);
    register('bells', p === 'port' && d.x > 36 && d.z < -13 && d.z > -20);
    register('yard', p === 'port' && d.x < 18 && d.z > 18);
    register('glove', y.stage === 'returning' && y.age > 0.91);
    register('behind', y.stage === 'ready' && d.x > 20.3);
    register('corner', y.stage === 'corner' && y.age > 0.61);
    register('flag', y.stage === 'lit' && g.time - port.stamp > 0.52);
    register('wind', f.slip && g.time - f.lostAt > 0.34);
    register('reach', f.slip && g.time - f.lostAt > 0.849);
    register('cover', f.coverAt != null && g.time - f.coverAt > 0.78);
    register('tug', f.letter === 2 && g.time - f.mark > 0.16);
    register('carry', f.letter === 2 && d.x > 10.23);
    register('offering', f.letter === 5 && g.time - f.mark > 0.42);
    register('toy', f.letter === 5 && g.time - f.mark > 2.31);
    register('under', p === 'port' && d.x > 7.06 && d.x < 7.55 && d.z < 0.893);
    register('letter', p === 'port' && f.letter === 5 && g.time - f.mark > 1.31);
    register('ferry', p === 'sail' && a > 2);
    register('cape', p === 'rescue' && a > 0.95);
    register('windup', p === 'bath' && houses[2].mode === 'wind' && houses[2].age > 0.31);
    register('launch', p === 'bath' && houses[2].mode === 'step' && houses[2].age > 0.08);
    register('peak', p === 'bath' && houses[2].height > 1.17);
    register('land', p === 'bath' && houses[2].mode === 'approach' && houses[2].age > 0.07);
    register('ear', p === 'lookout' && a > 2.66);
    register('listen', p === 'lookout' && a > 3.09);
    register('pier', p === 'homeward' && d.x < -13.51);
    register('kitten', p === 'homeward' && f.cat === 2 && g.time - f.last > 0.46);
    register('mop', p === 'reply' && a > 2.545);
    register('door', p === 'threshold' && a > 0.26);
    register('enter', p === 'threshold' && d.z < -0.31);
    register('lamp', p === 'board' && a > 0.58);
    register('title', p === 'win' && a > 5);
  }
  for (const vector of instructions) {
    if (bump && !collision && g.phase === 'herd' && vector[2]) {
      collision = true;
      for (let i = 0; i < 41; i++) step(1);
      step(0, 0, true);
      // Return to the recorded street position before replaying the next bark.
      for (let i = 0; i < 253; i++) step();
      for (let i = 0; i < 41; i++) step(-1);
    }
    step(...vector);
  }
  for (let i = 0; i < 320; i++) step();
  if (g.phase !== 'win' || (bump && !frames.paper)) throw new Error('Replay failed in ' + g.phase);
  if (stories && (!frames.letter || !g.photo || g.folk.cat !== 4)) throw new Error('Side story missed');
  const walk = Object.assign(new g.constructor(), structuredClone(g));
  walk.stroll();
  for (const [i, name] of ['docklit', 'nestlit'].entries()) {
    Object.assign(walk.dog, { x: [25.52, 29.48][i], z: -14.45 });
    walk.bark();
    for (let n = 0; n < 94; n++) walk.tick();
    frames[name] = structuredClone(walk);
    walk.tick(1, 0);
  }
  // Same controls and tick as normal gameplay. Do not recenter on
  // junctions. Snapshot on the way back as well as on the outward leg.
  const trail = Object.assign(new g.constructor(), structuredClone(frames.fork));
  let n = 0;
  let filming = false;
  function steer(x, z, prefix) {
    for (let i = 0; i < 800; i++) {
      const dx = x - trail.dog.x,
        dz = z - trail.dog.z,
        r = Math.hypot(dx, dz);
      if (r < 0.04) return;
      trail.tick(dx / r, dz / r);
      if (filming) expose(trail);
      if (n++ % 24 === 0) frames['tour' + String(n).padStart(4, '0')] = structuredClone(trail);
    }
    throw Error('Obstruction ' + [x, z] + ' from ' + [trail.dog.x, trail.dog.z]);
  }
  steer(-18, 2.55);
  for (let i = 0; i < 38; i++) trail.tick();
  filming = film === 'routes';
  for (const [j, lane] of [probe.upper, probe.lower].entries()) {
    for (const back of [0, 1]) {
      for (const [i, [x, z]] of (back ? [...lane].reverse() : lane).entries()) {
        steer(x, z);
        frames[(j ? 'low' : 'high') + back + '-' + i] = structuredClone(trail);
      }
      for (let i = 0; i < 43; i++) {
        trail.tick();
        if (filming) expose(trail);
        if (n++ % 24 === 0) frames['tour' + String(n).padStart(4, '0')] = structuredClone(trail);
      }
    }
  }
  // Mobile bug reports. Preserve the route state (including house positions)
  // and reproduce the camera from the side paths, off the replay centreline.
  for (const [key, state, x, z, yaw] of [
    ['quay', 'boots', -2.54, -2.23, 3.14],
    ['cottage', 'fork', -2.37, -7.42, 1.56],
    ['alley', 'fork', 12.23, -4.41, 1.5],
    ['smokehouse', 'fork', 20.5, -4.01, 1.5],
    ['pass', 'fork', 15.84, 0.51, 0],
    ['ropewalk', 'fork', -10.75, 2.61, 1.55],
    ['garden', 'fork', -12, -1.55, 2.2],
    ['fuel', 'fork', 30.18, 8.52, -0.5],
    ['pots', 'stone', -17.11, 0.36, -1.55],
    ['printbank', 'stone', -8.03, 7.41, 1.76],
    ['slipway', 'fork', 17, 5.94, 1],
    ['net', 'fork', 21.12, 3.53, -2],
    ['mast', 'fork', 20.48, 1.91, 1.94],
    ['orchard', 'fork', 0.7, -10.52, 1.8],
    ['wash', 'fork', 1.75, -10.26, 1.83],
    ['beach', 'fork', 40.1, 27.64, -1.78],
    ['below', 'fork', 7.97, 0.56, -1.57],
    ['strand', 'fork', 11.84, 5.14, 1.56],
    ['eastbank', 'fork', 24.36, 5.76, 1.56],
    ['dunes', 'fork', 38, 24.5, 0],
    ['jetty', 'fork', -1, 3.54, 1.56],
    ['stepsouth', 'stone', -27, 6.69, 0],
    ['copper', 'fork', 46.93, -10.98, 0],
    ['wheat', 'fork', 8.63, -15.99, 0],
    ['tar', 'fork', 8.02, 23.05, 0],
  ]) {
    const sample = Object.assign(new g.constructor(), structuredClone(frames[state]));
    Object.assign(sample.dog, { x, z, yaw, speed: 0 });
    Object.assign(sample.port, { leadX: 0, leadZ: 0 });
    if (state === 'fork')
      Object.assign(sample.folk, { letter: key === 'below' ? 2 : 1, slip: false, lostAt: -10, mark: -4 });
    if (key === 'quay') Object.assign(sample.houses[0], { x: -2.95, z: -10.65, mode: 'safe', landed: 3 });
    if (key === 'beach') {
      // The reference shot is after the two southern lights. Otherwise
      // the lost chick still answers before the fish can react.
      sample.port.finished[2] = sample.port.finished[3] = true;
      sample.port.chicks.forEach((v, i) => Object.assign(v, { found: true, follow: i }));
      sample.reaction = null;
      for (let i = 0; i < 99; i++) sample.tick();
      sample.bark();
      if (sample.reaction?.kind !== 'fish') throw Error('Missed breach at bird beach');
      for (let i = 0; i < 31; i++) sample.tick();
    }
    frames['check-' + key] = structuredClone(sample);
  }
  window.frames11 = frames;
  return Object.keys(frames);
}

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: canvas ? ['--disable-webgl'] : ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 } });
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
    await page.waitForFunction(() => window.probe?.ready, null, { timeout: 60000 });
    const isGL = await page.evaluate(() => {
      probe.start();
      return !!document.querySelector('#world').getContext('webgl2');
    });
    assert.equal(isGL, !canvas);
    const names = await page.evaluate(record, { instructions, bump, stories, film, rate });
    console.log('win', names.filter((n) => pattern.test(n)).join(', '));
    if (process.env.CLEAN)
      await page.addStyleTag({
        content:
          'body *:not(#world):not(:has(#world)){visibility:hidden!important} #world{visibility:visible!important}',
      });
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
        const total = await page.evaluate(() => filmRoll.length);
        for (let i = 0; i < total; i += 8) {
          const batch = await page.evaluate(
            (i) =>
              filmRoll
                .slice(i, i + 8)
                .map((g) => probe.still(Object.assign(new probe.game.constructor(), g))),
            i,
          );
          for (const jpeg of batch)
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
            probe.show(frames11[name]);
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
            return times;
          },
          { name, samples },
        );
        if (samples) console.log(JSON.stringify({ name, size, stats }));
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
