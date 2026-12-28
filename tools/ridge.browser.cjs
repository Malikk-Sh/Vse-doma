// Take a real 0.7-format checkpoint into the new chapter of the bundled
// HTML. Use real browser input and deterministic RAF timestamps, no access
// to the game's objects or its renderers.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const gl = process.argv.includes('--webgl');
const dir = process.env.OUTPUT || 'captures';
const market = process.argv.includes('--market');
const visit = process.argv.includes('--visit');
const tram = visit || process.argv.includes('--tram');
const url =
  (process.env.GAME_URL || 'http://localhost/standalone.html') +
  (visit ? '?start=tram' : market ? '?start=market' : '');
const portrait = { width: 390, height: 844 },
  landscape = { width: 844, height: 390 };
(async () => {
  mkdirSync(dir, { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: gl ? ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] : ['--disable-webgl'],
  });
  try {
    const page = await browser.newPage({
      offline: !process.env.GAME_URL,
      viewport: portrait,
      hasTouch: true,
    });
    if (gl) page.setDefaultTimeout(180000);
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
    if (!process.env.GAME_URL) await page.route(url, (r) => r.fulfill({ path: 'offline/Vse-doma-10.html' }));
    page.on('request', (req) => {
      if (!process.env.GAME_URL && req.url() !== url && /^https?:/.test(req.url())) errors.push(req.url());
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
    const start = async (opening = false) => {
      await page.waitForFunction(() => !document.getElementById('start').disabled, null, { polling: 100 });
      assert.equal(await page.evaluate(() => !!document.getElementById('world').getContext('webgl2')), gl);
      assert.match(
        await get('start'),
        visit && opening ? /К трамваю/ : market && opening ? /На рынок/ : /Продолжить/,
      );
      await page.keyboard.press('Enter');
      await clock(0);
    };
    await page.goto(url, { timeout: 90000 });
    await start(true);
    const keys = async (code, n) => {
      await page.keyboard.down(code);
      await clock(n);
      await page.keyboard.up(code);
    };
    if (market) {
      const current = () => page.evaluate(() => JSON.parse(sessionStorage.getItem('vse-doma/shore-visit')));
      const main = () => page.evaluate(() => localStorage.getItem('vse-doma/port-1'));
      const original = await main();
      await clock(2);
      assert.equal(await get('count'), '0 / 4');
      await keys('ArrowRight', 80);
      await shot('rope');
      await button('openSettings');
      await page.locator('#settings').waitFor({ state: 'visible' });
      await clock(4);
      // The application clears held keys on orientation change. Do not send
      // the next key until Chromium has delivered the real media event.
      await page.evaluate(() => {
        window.rotated = false;
        matchMedia('(orientation: landscape)').addEventListener(
          'change',
          () => {
            window.rotated = true;
          },
          { once: true },
        );
      });
      await page.setViewportSize(landscape);
      await page.waitForFunction(() => window.rotated, null, { polling: 50 });
      await clock(3);
      await button('done');
      await page.locator('#settings').waitFor({ state: 'hidden' });
      await clock(2);
      await shot('market-wide');
      await keys('ArrowRight', 239);
      await keys('ArrowUp', 27);
      await clock(20);
      await shot('sail');
      assert.match(await get('tip'), /Ухвати край/);
      await page.touchscreen.tap(499, 192);
      await clock(27);
      assert.equal((await current()).sail, 'carried');
      await page.reload({ timeout: 90000 });
      await start();
      await clock(5);
      assert.equal((await current()).sail, 'carried');
      await keys('ArrowRight', 157);
      await clock(91);
      await shot('launched');
      assert.equal((await current()).sail, 'returned');
      assert.equal((await current()).version, 2);
      assert.equal(await main(), original);
      assert.deepEqual(errors, []);
      console.log(
        gl ? 'WebGL2' : 'Canvas',
        'Market, rotation, single tap, reload with cloth, launch and save isolation passed.',
      );
      return;
    }
    if (tram) {
      const read = () =>
        page.evaluate(
          (v) =>
            JSON.parse(
              v ? sessionStorage.getItem('vse-doma/last-ride') : localStorage.getItem('vse-doma/port-1'),
            ).tram,
          visit,
        );
      const mainSave = () => page.evaluate(() => localStorage.getItem('vse-doma/port-1'));
      const original = await mainSave();
      const tap = () => page.touchscreen.tap(186, 231);
      if (visit) await clock(1);
      else await keys('ArrowRight', 133);
      assert.match(await get('tip'), /трамваю/);
      const session = await page.context().newCDPSession(page);
      const touch = (type, ...touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints });
      await touch('touchStart', { id: 1, x: 190, y: 517 });
      await touch('touchMove', { id: 1, x: 190, y: 396 });
      await page.locator('#stick').waitFor({ state: 'visible' });
      await clock(144);
      await touch('touchEnd');
      assert.match(await get('tip'), /педалям/);
      await shot('board');
      await keys('ArrowRight', 19);
      await tap();
      await clock(71);
      await button('openSettings');
      await clock(4);
      await page.setViewportSize(landscape);
      await clock(6);
      await button('done');
      await clock(3);
      await shot('enroute');
      await clock(154);
      assert.equal((await read()).at, 2);
      await keys('ArrowUp', 91);
      assert.match(await get('tip'), /Позови вагоновожатого/);
      await shot('depot');
      await tap();
      await clock(172);
      assert.equal((await read()).story, 'aboard');
      await page.reload({ timeout: 90000 });
      await start();
      await keys('ArrowLeft', 19);
      await tap();
      await clock(20);
      await tap();
      await clock(344);
      assert.equal((await read()).at, 0);
      await keys('ArrowUp', 65);
      assert.match(await get('tip'), /пассажира/);
      await tap();
      await clock(222);
      assert.equal((await read()).story, 'tea');
      await shot('supper');
      await tap();
      await clock(186);
      assert.equal((await read()).story, 'safe');
      assert.ok(await page.locator('#stub').isVisible());
      await shot('punch');
      await keys('ArrowDown', 66);
      await keys('ArrowRight', 34);
      await tap();
      await clock(214);
      assert.equal((await read()).at, 1);
      await keys('ArrowDown', 150);
      assert.equal((await read()).at, null);
      assert.equal(await get('count'), '1 / 4');
      if (visit) assert.equal(await mainSave(), original);
      assert.deepEqual(errors, []);
      console.log(
        gl ? 'WebGL2' : 'Canvas',
        visit ? 'Isolated ride, original save intact.' : 'Tram from the mill.',
        'Touch drag, rotation in transit, driver, reload, express, ticket and return passed.',
      );
      return;
    }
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
    // The compressed chart must land on the lights, including after reload.
    const lightPositions = await page
      .locator('#lights circle')
      .evaluateAll((lights) =>
        lights.map((light) => light.getAttribute('cx') + ' ' + light.getAttribute('cy')),
      );
    const [bells, nest] = [lightPositions[1], lightPositions[3]];
    assert.equal(bells, '88.41 -26.52');
    assert.equal(nest, '88.41 26.52');
    assert.ok((await course()).endsWith('L' + bells + 'L88.41 0L' + nest));
    assert.equal(await get('count'), '1 / 4');
    await shot('marked');
    await page.reload({ timeout: 90000 });
    await start();
    assert.ok((await course()).endsWith('L' + nest));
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
