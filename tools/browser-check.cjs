// Optional release check. Run npm start first, then use Playwright as for render:2d.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: [process.argv.includes('--webgl') ? '--enable-unsafe-swiftshader' : '--disable-webgl'],
  });
  try {
    const portrait = { width: 390, height: 844 },
      landscape = { width: 844, height: 390 };
    const context = await browser.newContext({ viewport: portrait, hasTouch: true });
    const failures = [];
    let page, session;
    async function open() {
      page = await context.newPage();
      page.setDefaultTimeout(180000);
      page.on('pageerror', (err) => failures.push(err.message));
      page.on('response', (res) => {
        if (!res.ok() && res.status() !== 304) failures.push(res.url());
      });
      session = await context.newCDPSession(page);
      await page.goto(process.env.GAME_URL || 'http://127.0.0.1:4173/');
    }
    const visible = (id) => page.waitForSelector('#' + id);
    const hidden = (id) => page.waitForSelector('#' + id, { state: 'hidden' });
    const tap = (id) => page.tap('#' + id);
    const touch = (type, ...touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints });
    const origin = { id: 1, x: 90, y: 310 },
      up = { ...origin, y: 251 },
      second = { id: 2, x: 302, y: 293 };
    const drag = async () => {
      await touch('touchStart', origin);
      await touch('touchMove', up);
      await visible('stick');
    };
    const key = 'vse-doma/port-1';
    const saved = () => page.evaluate((k) => localStorage.getItem(k), key);
    const tabSave = () => page.evaluate((k) => sessionStorage.getItem(k), key);
    const station = JSON.stringify({
      phase: 'homeward',
      lights: [true, true, true, true],
      letter: 0,
      cat: 4,
    });
    await open();
    await tap('start');
    await tap('skip');

    // Two simultaneous touches and a second drag must not bark. A tap
    // during a run opens the photo, which walking can still dismiss.
    await touch('touchStart', origin);
    await touch('touchStart', origin, second);
    await touch('touchEnd', second);
    await touch('touchEnd');
    await page.waitForTimeout(140);
    assert.equal(await page.isVisible('#memory'), false);
    await drag();
    await touch('touchStart', up, second);
    await touch('touchMove', up, { ...second, x: second.x - 25 });
    await touch('touchEnd', second);
    await page.waitForTimeout(140);
    assert.equal(await page.isVisible('#memory'), false);
    await touch('touchStart', up, second);
    await touch('touchEnd', second);
    await visible('memory');
    assert.ok(await page.isVisible('#stick'));
    await touch('touchMove', { ...origin, x: 168 });
    await hidden('memory');
    await touch('touchEnd');
    await hidden('stick');
    await page.keyboard.down('ArrowRight');
    await page.waitForTimeout(330);
    await page.keyboard.up('ArrowRight');
    await tap('openSettings');
    await tap('mute');
    await tap('music');
    await tap('done');
    await page.mouse.click(154, 349);

    // Migrate an old save, close the entire tab, and resume in another.
    await page.evaluate(([k, v]) => sessionStorage.setItem(k, v), [key, station]);
    await page.reload();
    assert.match(await page.textContent('#start'), /Продолжить/);
    assert.equal(await saved(), station);
    assert.equal(await tabSave(), null);
    await page.close();
    await open();
    assert.match(await page.textContent('#start'), /Продолжить/);
    await page.click('#start');
    await page.waitForFunction(() => document.getElementById('tip').textContent.includes('станцию'));
    const snapshot = await saved();
    assert.ok(snapshot);

    // Neither an interrupted tap nor the release of a finger after pause
    // or rotation should call the station.
    await drag();
    await touch('touchStart', up, second);
    await touch('touchCancel');
    await hidden('stick');
    await drag();
    await touch('touchStart', up, second);
    // Playwright normally forces an active window, even behind another tab.
    await session.send('Emulation.setFocusEmulationEnabled', { enabled: false });
    const other = await context.newPage();
    await other.bringToFront();
    await other.close();
    await page.bringToFront();
    await session.send('Emulation.setFocusEmulationEnabled', { enabled: true });
    await hidden('stick');
    await touch('touchEnd');
    await drag();
    await touch('touchStart', up, second);
    await page.keyboard.press('r');
    await hidden('stick');
    await visible('restartPrompt');
    await page.waitForTimeout(120);
    assert.equal(await saved(), snapshot);
    await page.keyboard.press('Escape');
    await page.waitForSelector('dialog', { state: 'hidden' });
    await touch('touchEnd');
    await drag();
    await touch('touchStart', up, second);
    await page.setViewportSize(landscape);
    await hidden('stick');
    await touch('touchEnd');
    await tap('openSettings');
    await tap('reset');
    if (process.env.MENU_CAPTURE) await page.screenshot({ path: process.env.MENU_CAPTURE });
    await tap('cancelReset');
    assert.equal(await saved(), snapshot);
    assert.match(await page.textContent('#tip'), /станцию/);
    await page.keyboard.press('r');
    await page.click('#confirmReset');
    await visible('skip');
    assert.equal(await saved(), null);
    assert.equal(await tabSave(), null);
    await page.keyboard.press('Space');
    await hidden('skip');

    // Keep a finger down through the entire answer at the door. Only
    // a new gesture can cross the threshold and clear the save.
    await page.evaluate(([k, v]) => localStorage.setItem(k, v), [key, snapshot]);
    await page.reload();
    await tap('start');
    await drag();
    await touch('touchStart', up, second);
    await touch('touchEnd', second);
    await page.waitForSelector('body.cinema', { state: 'attached' });
    await hidden('stick');
    await page.waitForSelector('body.running:not(.cinema)', { state: 'attached' });
    await touch('touchMove', { ...up, y: 224 });
    await page.waitForFunction(() => document.getElementById('tip').textContent.includes('коврик'));
    assert.equal(await page.isVisible('#stick'), false);
    await touch('touchEnd');
    await drag();
    await page.waitForSelector('body.cinema', { state: 'attached' });
    await touch('touchEnd');
    await page.waitForSelector('body.won', {
      state: 'attached',
      timeout: Number(process.env.ENDING_TIMEOUT_MS || 90000),
    });
    assert.equal(await saved(), null);
    assert.equal(await tabSave(), null);
    await tap('stroll');
    await drag();
    await touch('touchEnd');
    assert.equal(await saved(), null);
    assert.deepEqual(failures, []);
    console.log(
      'Keyboard, mouse, multitouch, focus, rotation, migration, reopen, cancel, restart, skip, ending and stroll passed',
    );
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
