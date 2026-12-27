// Take a real 0.7-format checkpoint into the new chapter of the bundled
// HTML. Use real browser input and deterministic RAF timestamps, no access
// to the game's objects or its renderers.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const gl = process.argv.includes('--webgl');
const dir = process.env.OUTPUT || 'captures';
const url = 'http://localhost/standalone.html';
const portrait = { width: 390, height: 844 },
  landscape = { width: 844, height: 390 };
(async () => {
  mkdirSync(dir, { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: gl ? ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] : ['--disable-webgl'],
  });
  try {
    const page = await browser.newPage({ offline: true, viewport: portrait, hasTouch: true });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (
        !gl &&
        m.text().startsWith('THREE.WebGLRenderer:') &&
        (m.text().includes('commandline switch') || m.text().endsWith('Error creating WebGL context.'))
      )
        return;
      if (m.type() === 'error') errors.push(m.text().slice(0, 200));
    });
    await page.route(url, (r) => r.fulfill({ path: 'offline/Vse-doma-08.html' }));
    page.on('request', (req) => {
      if (req.url() !== url && /^https?:/.test(req.url())) errors.push(req.url());
    });
    await page.addInitScript(() => {
      const key = 'vse-doma/port-1';
      if (!localStorage.getItem(key))
        localStorage.setItem(
          key,
          JSON.stringify({ phase: 'port', lights: [true, false, false, false], last: 0 }),
        );
      let frame,
        tick = 0;
      window.requestAnimationFrame = (fn) => (frame = fn);
      window.advance = (n) => {
        do {
          const step = Math.min(5, n);
          tick += step;
          n -= step;
          frame(1000 + (tick * 1000) / 60 + (tick ? 0.001 : 0));
        } while (n > 0);
      };
    });
    const clock = (n) => page.evaluate((n) => window.advance(n), n);
    const get = (id) => page.locator('#' + id).textContent();
    const course = () => page.locator('#course').getAttribute('d');
    const shot = (name) =>
      page.screenshot({ path: join(dir, (gl ? 'gl' : 'canvas') + '-input-' + name + '.jpg'), quality: 95 });
    const button = async (id) => {
      const { x, y } = await page.locator('#' + id).evaluate((el) => {
        const r = el.getBoundingClientRect();
        return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
      });
      await page.touchscreen.tap(x, y);
    };
    const start = async () => {
      await page.waitForFunction(() => !document.getElementById('start').disabled, null, { polling: 100 });
      assert.equal(await page.evaluate(() => !!document.getElementById('world').getContext('webgl2')), gl);
      assert.match(await get('start'), /Продолжить/);
      await page.keyboard.press('Enter');
      await clock(0);
    };
    await page.goto(url, { timeout: 90000 });
    await start();
    const keys = async (code, n) => {
      await page.keyboard.down(code);
      await clock(n);
      await page.keyboard.up(code);
    };
    await keys('ArrowRight', 108);
    assert.match(await get('tip'), /верфь через рупор/);
    await page.touchscreen.tap(188, 331);
    await clock(6);
    await shot('bark');
    await clock(54);
    assert.match(await get('tip'), /отметить верфь/);
    assert.equal(await get('count'), '1 / 4');
    await shot('vertical');
    await button('openSettings');
    await clock(4);
    await page.setViewportSize(landscape);
    await clock(3);
    await button('done');
    await page.locator('#settings').waitFor({ state: 'hidden' });
    await clock(1);
    assert.match(await get('tip'), /отметить верфь/);
    await shot('rotated');
    // A real drag cancels the telephoto shot before the first movement.
    const session = await page.context().newCDPSession(page);
    const touch = (type, ...touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints });
    await touch('touchStart', { id: 1, x: 320, y: 235 });
    await touch('touchMove', { id: 1, x: 402, y: 235 });
    // Chromium coalesces touch moves. A software GPU can delay delivery
    // well past a presentation frame. Step the clock only after delivery.
    await page.locator('#stick').waitFor({ state: 'visible', timeout: 10000 });
    await clock(1);
    assert.doesNotMatch(await get('tip'), /отметить/);
    assert.equal(await course(), null);
    await clock(49);
    await touch('touchEnd');
    await page.locator('#stick').waitFor({ state: 'hidden', timeout: 10000 });
    assert.match(await get('tip'), /чаек через рупор/);
    await page.mouse.click(471, 235);
    await clock(61);
    assert.match(await get('tip'), /отметить гнездо/);
    await shot('birds');
    await page.keyboard.press('Space');
    await clock(5);
    assert.match(await course(), /82 -29L82 0L82 29/);
    assert.equal(await get('count'), '1 / 4');
    await shot('marked');
    await page.reload({ timeout: 90000 });
    await start();
    assert.match(await course(), /82 29/);
    assert.doesNotMatch(await get('tip'), /отметить/);
    assert.deepEqual(errors, []);
    console.log(
      gl ? 'WebGL2' : 'Canvas',
      'Legacy checkpoint, keyboard approach, tap, pause, rotation, drag, mouse, pin and reload passed offline.',
    );
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
