// Inputs enter via the browser. The test only reads the chart, prompts
// and web storage. Neither the simulation nor its renderer is exposed.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { join } = require('node:path');
const { mkdirSync } = require('node:fs');
const out = process.env.OUTPUT || 'captures';
const south = process.argv.includes('--south');
const gl = process.argv.includes('--webgl');
const wide = { width: 844, height: 390 },
  tall = { width: 390, height: 844 };
const url = 'http://localhost/standalone.html?start=birds';
(async () => {
  mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: gl ? ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] : ['--disable-webgl'],
  });
  try {
    const page = await browser.newPage({ offline: true, viewport: tall, hasTouch: true });
    page.setDefaultTimeout(180000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.route(url, (r) => r.fulfill({ path: 'offline/Vse-doma-12.html' }));
    await page.addInitScript(() => {
      if (!localStorage.getItem('vse-doma/port-1'))
        localStorage.setItem(
          'vse-doma/port-1',
          JSON.stringify({ phase: 'port', lights: [true, false, false, false], last: 0 }),
        );
      let callback,
        tick = 0;
      window.requestAnimationFrame = (f) => (callback = f);
      window.advance = (n) => {
        do {
          const step = Math.min(5, n);
          n -= step;
          tick += step;
          callback(1000 + (tick * 1000) / 60 + (tick ? 0.001 : 0));
        } while (n > 0);
      };
    });
    const advance = (n) => page.evaluate((n) => window.advance(n), n);
    const main = () => page.evaluate(() => localStorage.getItem('vse-doma/port-1'));
    const current = () => page.evaluate(() => JSON.parse(sessionStorage.getItem('vse-doma/first-flight')));
    const get = (id) => page.locator('#' + id).textContent();
    const shot = (name) => page.screenshot({ path: join(out, name + '.jpg'), quality: 95 });
    const call = async () => {
      await page.touchscreen.tap(188, 220);
      await advance(25);
    };
    const open = async (first) => {
      if (first) await page.goto(url);
      else await page.reload();
      await page.waitForFunction(() => !document.getElementById('start').disabled, null, {
        polling: 100,
        timeout: 90000,
      });
      assert.equal(await page.evaluate(() => !!document.getElementById('world').getContext('webgl2')), gl);
      assert.match(await get('start'), first ? /На Птичий остров/ : /Продолжить/);
      await page.keyboard.press('Enter');
      await advance(0);
      await advance(4);
    };
    const walk = async (x, z) => {
      const [u, v] = await page
        .locator('#pin')
        .evaluate((el) => [+el.getAttribute('cx'), +el.getAttribute('cy')]);
      const dx = x - (17 + (u - 51.45) / 1.76),
        dz = z - (v > 26.52 ? 19.55 + (v - 26.52) / 1.045 : 2.55 + v / 1.56);
      const length = Math.hypot(dx, dz);
      await page.mouse.move(188, 220);
      await page.mouse.down();
      await page.mouse.move(188 + (dx * 90) / length, 220 + (dz * 90) / length);
      await advance(Math.round((length * 60) / 4.75));
      await page.mouse.up();
      await advance(3);
    };
    await open(true);
    const original = await main();
    assert.equal(await get('count'), '3 / 4');
    await walk(33.94, 19.5);
    await walk(34.8, 17.4);
    await call();
    assert.deepEqual((await current()).flock, [0]);
    await walk(36.8, 22.29);
    await call();
    assert.deepEqual((await current()).flock, [0, 1]);
    await walk(40.5, 22.62);
    await call();
    await walk(41.38, 18.48);
    await advance(104);
    assert.equal(await get('count'), '4 / 4');
    assert.match(await get('tip'), /научи малыша/);
    await shot('family');
    await call();
    assert.match(await get('tip'), /флюгер/);
    const path = south
      ? [
          [43.31, 22.07],
          [46.9, 23.36],
          [49.14, 22.84],
        ]
      : [
          [40.55, 18.55],
          [40.55, 14.79],
          [44.03, 14.79],
          [44.03, 16.75],
          [45.61, 16.75],
          [48.17, 16.31],
          [50.32, 17.42],
        ];
    for (const [x, z] of path) await walk(x, z);
    await walk(50.81, 19.88);
    assert.match(await get('tip'), /позови малыша/);
    assert.ok((await current()).drawing.length > 12);
    await shot('point');
    await open(false);
    await advance(8);
    assert.match(await get('tip'), /позови малыша/);
    await page.setViewportSize(wide);
    await advance(6);
    await call();
    await advance(48);
    assert.match(await get('tip'), /Полетел/);
    await shot('aloft');
    await advance(257);
    await shot('land');
    assert.doesNotMatch(await get('tip'), /Полетел/);
    assert.equal((await current()).feather, true);
    await advance(172);
    await shot('home');
    await advance(124);
    await open(false);
    assert.equal((await current()).feather, true);
    assert.equal(await get('count'), '4 / 4');
    assert.equal(await main(), original);
    assert.deepEqual(errors, []);
    console.log(
      gl ? 'WebGL' : 'Canvas',
      south ? 'south' : 'north',
      'four lights, drag, taps, rotation, two reloads, souvenir and isolation passed',
    );
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
