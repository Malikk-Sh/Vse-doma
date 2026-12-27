// Optional browser smoke test with real MP3 decoding and Web Audio. Assets
// are served from disk by Playwright. No server, site or device is needed.
const { chromium } = require('playwright');
const { build } = require('esbuild');
const assert = require('node:assert/strict');

// Start the real sea buffer one second before the join, sampling the
// unattenuated output so that the weather mix cannot hide a gap.
async function checkSea(page) {
  await page.waitForFunction(() => window.surf && ctx.currentTime > surf.join + 0.4);
  const levels = await page.evaluate(() => surf.levels);
  const minimum = Math.min(...levels);
  const maximum = Math.max(...levels);
  console.log({ sea: { windows: levels.length, minimum, maximum } });
  assert.ok(levels.length > 10 && minimum > -33 && maximum < -10);
}

async function run(browser, mono, failPort) {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  const result = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
        import { audioBank } from './src/sound.js';
        import { Harbour } from './src/game.js';
        const sound = audioBank(), g = new Harbour();
        const update = () => sound.update(g);
        window.cue = (phase, age = 0) => {
          g.enter(phase);
          g.age = age;
          if (phase === 'lookout') Object.assign(g.dog, { x: 0, z: -8.97 });
          if (phase === 'reply') Object.assign(g.dog, { x: -27, z: 2.35 });
          update();
        };
        window.sound = sound;
        window.railSound = type => {
          const n=window.effects;
          sound.event({type,x:g.dog.x,z:g.dog.z,dir:-1,speed:5.6},g);
          return window.effects-n;
        };
        window.knock = () => sound.event({type: 'knock', x: -27, z: 0}, g);
        document.getElementById('go').onclick = () => {
          sound.enable();
          setInterval(update, 1000 / 60);
        };
      `,
    },
    bundle: true,
    write: false,
    loader: { '.mp3': 'dataurl' },
  });
  await page.route('http://game.test/**', (route) => {
    const file = new URL(route.request().url()).pathname.slice(1);
    if (!file) return route.fulfill({ contentType: 'text/html', body: '<button id="go">Go</button>' });
    if (failPort && file === 'port.mp3') return route.abort();
    if (!['rain.mp3', 'port.mp3', 'aria.mp3', 'sea.mp3'].includes(file)) return route.abort();
    return route.fulfill({
      path: './public/' + file,
      contentType: 'audio/mpeg',
      headers: { 'accept-ranges': 'bytes' },
    });
  });
  await page.goto('http://game.test/');
  await page.evaluate((mono) => {
    window.music = [];
    window.effects = 0;
    window.peaks = [];
    window.AudioContext = class extends AudioContext {
      constructor() {
        super();
        window.ctx = this;
        if (mono) this.destination.channelCount = 1;
        const meter = this.createAnalyser();
        meter.fftSize = 4096;
        const data = new Float32Array(meter.fftSize);
        const gain = this.createGain.bind(this);
        this.createGain = () => {
          const master = gain();
          this.createGain = gain;
          master.connect(meter);
          return master;
        };
        setInterval(() => {
          meter.getFloatTimeDomainData(data);
          peaks.push(Math.max(...data, -Math.min(...data)));
        }, 20);
      }
      createBufferSource() {
        const node = super.createBufferSource();
        const start = node.start.bind(node);
        node.start = (...args) => {
          if (node.buffer.duration > 50) music.push(node.loop ? 'port' : 'aria');
          else if (node.loop && node.buffer.duration > 30) {
            const meter = this.createAnalyser();
            meter.fftSize = 1024;
            const data = new Float32Array(meter.fftSize);
            node.connect(meter);
            args[1] = node.buffer.duration - 1;
            const join = this.currentTime + 1;
            const levels = [];
            window.surf = { levels, join };
            const id = setInterval(() => {
              if (this.currentTime < join - 0.4) return;
              if (this.currentTime > join + 0.4) return clearInterval(id);
              meter.getFloatTimeDomainData(data);
              let sum = 0;
              for (const x of data) sum += x * x;
              levels.push(10 * Math.log10(sum / data.length));
            }, 10);
          } else effects++;
          start(...args);
        };
        return node;
      }
    };
  }, mono);
  await page.addScriptTag({ content: result.outputFiles[0].text });
  await page.click('#go');
  await page.waitForFunction(() => ctx.state === 'running' && peaks.some((p) => p > 0.001));
  if (!mono) await checkSea(page);
  await page.evaluate(() => cue('herd'));
  if (!failPort) await page.waitForFunction(() => music.length === 1);
  // Real decoded sources for the pedal, through bell, axles, brake,
  // driver's step and punch. They must work with a missing piano too.
  await page.evaluate(() => cue('port'));
  const line = await page.evaluate(async () => {
    const counts = [];
    peaks.length = 0;
    for (const type of ['dispatch', 'through', 'rail', 'brake', 'boots', 'punch']) {
      counts.push(railSound(type));
      await new Promise((resolve) => setTimeout(resolve, 480));
    }
    await new Promise((resolve) => setTimeout(resolve, 310));
    return { counts, peak: Math.max(...peaks) };
  });
  assert.deepEqual(line.counts, [2, 3, 2, 2, 1, 1]);
  assert.ok(line.peak > 0.01 && line.peak < 1);
  console.log({ line });
  await page.evaluate(() => sound.pause(true));
  await page.waitForFunction(() => ctx.state === 'suspended');
  await page.evaluate(() => {
    sound.toggleMusic();
    sound.pause(false);
    sound.toggleMusic();
    cue('sailhome');
    cue('arrival');
    cue('lookout', 2.51);
  });
  await page.waitForFunction(() => ctx.state === 'running');
  await page.waitForTimeout(300);
  const first = await page.evaluate(() => {
    peaks.length = 0;
    const count = effects;
    knock();
    return effects - count;
  });
  assert.equal(first, 1);
  await page.waitForTimeout(430);
  const distant = await page.evaluate(() => {
    const peak = Math.max(...peaks);
    cue('back');
    cue('reply', 0.67);
    peaks.length = 0;
    knock();
    return peak;
  });
  await page.waitForTimeout(430);
  const nearby = await page.evaluate(() => {
    cue('threshold');
    return Math.max(...peaks);
  });
  assert.ok(distant > 0.04 && distant < nearby && nearby > 0.24, JSON.stringify({ distant, nearby }));
  const expected = failPort ? [] : ['port'];
  assert.deepEqual(await page.evaluate(() => music), expected);
  await page.evaluate(() => cue('board', 0.4));
  await page.waitForFunction(() => music.includes('aria'));
  await page.evaluate(() => {
    cue('voyage');
    sound.toggle();
  });
  await page.waitForTimeout(450);
  assert.equal(await page.evaluate(() => Math.max(...peaks.slice(-5))), 0);
  await page.evaluate(() => {
    cue('win');
    sound.toggle();
    sound.pause(true);
    sound.pause(false);
  });
  await page.waitForFunction(() => ctx.state === 'running' && peaks.at(-1) > 0.005);
  const readings = await page.evaluate(() => ({ music, peak: Math.max(...peaks) }));
  assert.deepEqual(readings.music, [...expected, 'aria']);
  assert.ok(readings.peak < 1);
  assert.deepEqual(errors, []);
  console.log({ mono, failPort, distant, nearby, ...readings });
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  try {
    await run(browser, false, false);
    await run(browser, true, true);
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
