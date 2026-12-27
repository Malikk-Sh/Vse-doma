// Run after npm run build. Simulate a lost atlas, a cancelled load and a
// successful round trip between graphics modes with the same living game.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  });
  try {
    const portrait = { width: 360, height: 800 },
      landscape = { width: 844, height: 390 };
    const page = await browser.newPage({ viewport: portrait, hasTouch: true });
    // Allow time for software WebGL to compile shaders on a busy CI runner.
    page.setDefaultTimeout(150000);
    const errors = [];
    let release,
      mode = 'fail',
      requests = 0;
    const photos = process.env.OUTPUT || 'captures';
    mkdirSync(photos, { recursive: true });
    page.on('pageerror', (e) => errors.push(e.message));
    await page.route('http://game.test/**', async (request) => {
      const file = new URL(request.request().url()).pathname.slice(1) || 'index.html';
      if (!/^[a-zA-Z0-9.\-]+$/.test(file)) return request.abort();
      if (file.endsWith('.webp')) requests++;
      if (file === 'heights.webp') {
        if (mode === 'fail') return request.fulfill({ status: 404, body: '' });
        if (mode === 'delay') await new Promise((r) => (release = r));
      }
      return request.fulfill({ path: 'dist/' + file });
    });
    await page.addInitScript(() => {
      if (!localStorage.getItem('vse-doma/port-1'))
        localStorage.setItem(
          'vse-doma/port-1',
          JSON.stringify({ phase: 'port', lights: [true, false, false, false], last: 0, waypoint: 2 }),
        );
      let cb,
        time = 1000;
      window.requestAnimationFrame = (fn) => (cb = fn);
      window.frame = (dt = 0) => cb((time += dt));
    });
    const step = (ms = 0) => page.evaluate((ms) => window.frame(ms), ms);
    const selector = (key) => page.locator('#' + key);
    const tap = (key) => selector(key).tap();
    const shot = (name) => page.screenshot({ path: join(photos, 'graphics-' + name + '.jpg'), quality: 93 });
    const isGL = () => page.evaluate(() => !!document.getElementById('world').getContext('webgl2'));
    const preference = () => page.evaluate(() => localStorage.getItem('vse-doma/graphics'));
    const position = () =>
      page.evaluate(() => ['cx', 'cy'].map((k) => document.getElementById('pin').getAttribute(k)).join('/'));
    const saved = () => page.evaluate(() => localStorage.getItem('vse-doma/port-1'));
    const ready = async () => {
      await page.waitForFunction(() => !document.getElementById('start').disabled, null, { polling: 100 });
      await page.keyboard.press('Enter');
      await step();
      await step(50);
    };
    const move = async () => {
      const before = await position();
      const session = await page.context().newCDPSession(page);
      const event = (type, ...touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints });
      await event('touchStart', { x: 130, y: 214 });
      await event('touchMove', { x: 221, y: 214 });
      await selector('stick').waitFor({ state: 'visible' });
      await step(80);
      await event('touchEnd');
      await selector('stick').waitFor({ state: 'hidden' });
      assert.notEqual(await position(), before);
      await session.detach();
    };
    await page.goto('http://game.test/');
    await ready();
    assert.equal(await isGL(), true);
    assert.equal(requests, 0);
    const start = await position(),
      initial = await saved();
    await tap('openSettings');
    await step();
    await shot('portrait');
    await tap('lightMode');
    await page.waitForFunction(
      () => document.getElementById('graphicsHelp').textContent.includes('не загрузилась'),
      null,
      { polling: 100 },
    );
    assert.equal(await isGL(), true);
    assert.equal(await preference(), null);
    mode = 'delay';
    await tap('lightMode');
    for (let i = 0; i < 100 && !release; i++) await page.waitForTimeout(20);
    assert.ok(release);
    await tap('done');
    await step();
    release();
    await page.waitForTimeout(300);
    assert.equal(await isGL(), true);
    assert.equal(await preference(), null);
    mode = 'normal';
    await tap('openSettings');
    await page.setViewportSize(landscape);
    await step();
    await tap('lightMode');
    await page.waitForSelector('#lightMode[aria-checked=true]');
    await step();
    await shot('landscape');
    assert.equal(await isGL(), false);
    assert.equal(await preference(), 'canvas');
    assert.equal(await position(), start);
    assert.equal(await saved(), initial);
    await tap('done');
    await step();
    await move();
    assert.equal(await selector('count').textContent(), '1 / 4');
    assert.ok(await selector('course').getAttribute('d'));
    await page.reload();
    await ready();
    assert.equal(await isGL(), false);
    const restored = await position();
    await tap('openSettings');
    await step();
    await tap('lightMode');
    await page.waitForSelector('#lightMode[aria-checked=false]');
    await step();
    await tap('done');
    await step();
    assert.equal(await preference(), null);
    assert.equal(await isGL(), true);
    assert.equal(await position(), restored);
    assert.ok(await selector('course').getAttribute('d'));
    await move();
    await shot('return');
    assert.deepEqual(errors, []);
    console.log(
      'Graphics: zero initial plate requests, failed and cancelled 2D loading, 3D → 2D, reload and 2D → 3D, checkpoint, course, controls and orientation passed.',
    );
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
