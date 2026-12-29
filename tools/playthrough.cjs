// Feed the reference route to the unmodified offline HTML. Only wall time
// and pointer capture (unavailable to synthetic events) are substituted.
// Real input, capture and tab lifecycle are exercised by browser-check.cjs.
const { chromium } = require('playwright');
const { execFileSync } = require('node:child_process');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--disable-webgl'],
  });
  try {
    for (const [stories, ridge, tram, flight] of [
      [false, false],
      [true, false],
      [false, true],
      [false, false, true],
      [true, false, true, true],
    ]) {
      if (process.argv.includes('--flight') && !flight) continue;
      const tape = JSON.parse(
        execFileSync(process.execPath, [
          'tools/route-11.mjs',
          '--tape',
          ...(stories ? ['--stories'] : []),
          ...(ridge ? ['--ridge'] : []),
          ...(flight ? ['--flight'] : []),
          ...(tram ? ['--tram'] : []),
        ]),
      );
      const page = await browser.newPage({
        viewport: stories ? { width: 844, height: 390 } : { width: 390, height: 844 },
        offline: true,
      });
      const errors = [];
      page.on('pageerror', (err) => errors.push(err.message));
      const url = 'http://localhost/offline.html';
      await page.route(url, (route) => route.fulfill({ path: 'offline/Vse-doma-12.html' }));
      page.on('request', (req) => {
        if (req.url() !== url && /^https?:/.test(req.url())) errors.push(req.url());
      });
      await page.addInitScript(() => {
        let callback,
          tick = 0;
        window.requestAnimationFrame = (fn) => {
          callback = fn;
        };
        window.advance = (steps) => {
          tick += steps;
          callback(1000 + (tick * 1000) / 60 + (tick ? 0.001 : 0));
        };
        HTMLCanvasElement.prototype.setPointerCapture = () => {};
      });
      await page.goto(url);
      await page.waitForFunction(
        () => {
          window.advance(0);
          return !document.querySelector('#start').disabled;
        },
        null,
        { polling: 100 },
      );
      const finish = await page.evaluate(
        ({ tape, ridge, tram, flight }) => {
          const get = (id) => document.getElementById(id);
          get('start').click();
          const point = (type, x = 0, z = 0) => {
            get('world').dispatchEvent(
              new PointerEvent('pointer' + type, {
                isPrimary: true,
                pointerId: 1,
                pointerType: 'touch',
                clientX: 180 + x * 84,
                clientY: 210 + z * 84,
                button: 0,
              }),
            );
          };
          let fledged = false;
          let drag = false,
            ticket = false;
          let pinned = false,
            dock = false,
            nest = false;
          for (let i = 0; i < tape.length; ) {
            const [x, z, bark] = tape[i];
            if (drag && ((x === 0 && z === 0) || bark)) {
              point('up');
              drag = false;
            }
            if (bark) {
              point('down');
              point('up');
            }
            if (x || z) {
              if (!drag || get('stick').hidden) point('down');
              point('move', x, z);
              drag = true;
            }
            let count = 1;
            while (count < 5 && i + count < tape.length) {
              const [nx, nz, tap] = tape[i + count];
              if (tap || Math.abs(nx - x) + Math.abs(nz - z) > 1e-8) break;
              count++;
            }
            window.advance(count);
            if (flight) fledged ||= get('tip').textContent === 'Полетел!';
            if (tram) ticket ||= !get('stub').hidden;
            if (ridge) {
              pinned ||= !!get('course').getAttribute('d');
              dock ||= get('tip').textContent.includes('отметить верфь');
              nest ||= get('tip').textContent.includes('отметить гнездо');
            }
            i += count;
          }
          for (let i = 0; i < 60; i++) window.advance(5);
          if (flight && !fledged) throw Error('Chick did not land');
          if (tram && !ticket) throw Error('Missed the ticket');
          if (ridge && !(pinned && dock && nest)) throw Error('A ridge choice never reached the screen');
          return [document.body.className, get('tip').textContent, get('count').textContent];
        },
        { tape, ridge, tram, flight },
      );
      console.log(
        flight ? 'First flight' : stories ? 'Side stories' : ridge ? 'Ridge' : tram ? 'Tram' : 'Direct',
        tape.length,
        finish,
        errors,
      );
      assert.ok(finish[0].includes('won'));
      assert.deepEqual(errors, []);
      await page.evaluate(() => {
        document.getElementById('stroll').click();
        window.advance(3);
      });
      assert.equal(await page.locator('body').getAttribute('class'), 'running');
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
