// Run against npm start. Replay the walked tour with touch input on Canvas.
// At each milestone reload a real tab and verify that the saved puzzle
// remains playable. No production test hooks or test-only map corridors.
const { chromium } = require('playwright');
const { execFileSync } = require('node:child_process');
const assert = require('node:assert/strict');
const { mkdirSync } = require('node:fs');
const out = process.env.OUTPUT || 'captures';
const gameURL = (process.env.GAME_URL || 'http://127.0.0.1:4173/') + '?start=shore';
const key = 'vse-doma/living-shore';
const { tape, shots } = JSON.parse(
  execFileSync(process.execPath, ['tools/shore-tour.mjs'], {
    stdio: ['ignore', 'pipe', 'ignore'],
    maxBuffer: 8000000,
  }),
);
const switchMode = process.argv.includes('--switch');
(async () => {
  mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: switchMode ? ['--enable-unsafe-swiftshader'] : ['--disable-webgl', '--disable-gpu'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true });
    page.setDefaultTimeout(180000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(() => {
      if (!sessionStorage.getItem('test/seed')) {
        sessionStorage.setItem('test/seed', '1');
        localStorage.setItem('vse-doma/graphics', 'canvas');
        sessionStorage.setItem('vse-doma/shore-visit', 'market');
        localStorage.setItem('vse-doma/port-1', 'story');
      }
      let fn,
        n = 0;
      window.requestAnimationFrame = (f) => (fn = f);
      window.step = (count) => {
        n += count;
        fn(1000 + (n * 1000) / 60 + (n ? 0.001 : 0));
      };
      HTMLCanvasElement.prototype.setPointerCapture = () => {};
    });
    const get = async (id) => page.locator('#' + id).textContent();
    const save = async () => page.evaluate((k) => JSON.parse(sessionStorage.getItem(k)), key);
    async function open(first = false) {
      if (first) await page.goto(gameURL);
      else await page.reload();
      await page.waitForFunction(() => !document.getElementById('start').disabled, null, { polling: 100 });
      assert.match(await get('start'), first ? /На живой берег/ : /Продолжить/);
      await page.keyboard.press('Enter');
      await page.evaluate(() => {
        step(0);
        step(1);
      });
    }
    await open(true);
    assert.equal(await get('count'), '2 / 4');
    const pin = () => page.locator('#pin').evaluate((el) => [el.getAttribute('cx'), el.getAttribute('cy')]);
    const click = (id) => page.locator('#' + id).evaluate((e) => e.click());
    const snap = (name) => page.screenshot({ path: out + '/' + name + '.jpg', quality: 94 });
    async function toggle() {
      await click('lightMode');
      await page.waitForFunction(() => !document.getElementById('lightMode').disabled, null, {
        polling: 120,
      });
      await page.evaluate(() => step(0));
    }
    if (switchMode) {
      const start = await pin();
      await page.keyboard.down('ArrowDown');
      await page.evaluate(() => {
        step(5);
        step(5);
      });
      await page.keyboard.up('ArrowDown');
      const before = await pin();
      assert.notDeepEqual(before, start);
      await click('openSettings');
      const state = await save();
      await toggle();
      assert.ok(await page.evaluate(() => !!document.getElementById('world').getContext('webgl2')));
      await page.setViewportSize({ width: 360, height: 812 });
      await page.evaluate(() => step(5));
      assert.deepEqual(await pin(), before);
      await toggle();
      assert.ok(await page.evaluate(() => !!document.getElementById('world').getContext('2d')));
      await click('done');
      await page.evaluate(() => step(0));
      assert.deepEqual(await pin(), before);
      assert.deepEqual(await save(), state);
      await page.touchscreen.tap(155, 345);
      await page.evaluate(() => step(5));
      assert.deepEqual(errors, []);
      console.log(
        'Round trip between renderers during pause, rotation, same position and save, resumed touch',
      );
      return;
    }
    let at = 0;
    async function until(time) {
      const end = Math.round(time * 60);
      await page.evaluate(
        (rows) => {
          const point = (type, x = 0, z = 0) =>
            document
              .getElementById('world')
              .dispatchEvent(
                new PointerEvent('pointer' + type, {
                  isPrimary: true,
                  pointerType: 'touch',
                  pointerId: 1,
                  clientX: 168 + 84 * x,
                  clientY: 223 + 84 * z,
                  button: 0,
                }),
              );
          let drag = false;
          for (let i = 0; i < rows.length; ) {
            const [x, z, bark] = rows[i];
            if (drag && ((!x && !z) || bark)) {
              point('up');
              drag = false;
            }
            if (bark) {
              point('down');
              point('up');
            }
            if (x || z) {
              if (!drag) point('down');
              point('move', x, z);
              drag = true;
            }
            let count = 1;
            while (count < 5 && i + count < rows.length) {
              const [u, v, b] = rows[i + count];
              if (b || Math.abs(x - u) + Math.abs(z - v) > 1e-8) break;
              count++;
            }
            step(count);
            i += count;
          }
          if (drag) point('up');
        },
        tape.slice(at, end),
      );
      at = end;
    }
    // Save actual persisted records, then reload the same tab for
    // each one after the uninterrupted run.
    const found = [];
    for (const [name, time] of Object.entries({
      gate: shots.gate,
      cargo: shots.yard,
      corner: shots.cast - 3.1,
      launch: shots.cast,
      lit: shots.empty,
      stairs: shots.stairs,
      island: shots.birds,
      back: shots.back,
    })) {
      await until(time);
      const record = await save();
      console.log(name, record.yard, record.lights, await pin());
      if (['cargo', 'corner', 'launch', 'lit'].includes(name)) {
        assert.equal(record.yard, ['launch', 'lit'].includes(name) ? 'lit' : name);
        found.push([name, record]);
      }
      if (name === 'launch') {
        await click('openSettings');
        await page.evaluate(() => {
          for (let i = 0; i < 14; i++) step(5);
        });
        assert.deepEqual(await save(), record);
        await click('done');
        await page.evaluate(() => step(0));
      }
      if (name === 'island') assert.equal(record.birdShore, 'nest');
      await snap(name);
    }
    for (const [name, record] of found) {
      await page.evaluate(([k, v]) => sessionStorage.setItem(k, JSON.stringify(v)), [key, record]);
      await page.setViewportSize(
        name === 'corner' ? { width: 360, height: 812 } : { width: 390, height: 844 },
      );
      await open();
      const next = await save();
      assert.deepEqual(next.lights, record.lights);
      assert.equal(next.yard, record.yard);
      assert.equal(await get('count'), record.lights[2] ? '3 / 4' : '2 / 4');
      await snap('reload-' + name);
    }
    assert.deepEqual(
      await page.evaluate(() => [
        sessionStorage.getItem('vse-doma/shore-visit'),
        localStorage.getItem('vse-doma/port-1'),
      ]),
      ['market', 'story'],
    );
    for (const [width, height] of [
      [390, 844],
      [360, 812],
      [844, 390],
    ]) {
      await page.setViewportSize({ width, height });
      await click('openSettings');
      const before = await pin();
      const button = page.locator('#fullscreen');
      if (await button.isEnabled()) {
        for (const wanted of [true, false]) {
          await button.focus();
          await page.keyboard.press('Enter');
          await page.waitForFunction((active) => !!document.fullscreenElement === active, wanted, {
            polling: 100,
            timeout: 16000,
          });
        }
        console.log(width, height, 'fullscreen');
      }
      await page.evaluate(() => step(5));
      assert.deepEqual(await pin(), before);
      await click('done');
      await page.evaluate(() => step(0));
    }
    assert.deepEqual(errors, []);
    console.log('Upper lane, boots, puzzle, pause, return, stairs, island, four reloads, isolated session');
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
