// Optional development tool. The shipped game needs neither Playwright nor Chromium.
const { chromium } = require('playwright');
const { build } = require('esbuild');
const { writeFile } = require('node:fs/promises');

async function bakeAssets() {
  const bundle = await build({ entryPoints: ['tools/atlas.js'], bundle: true, format: 'iife', write: false });
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--enable-unsafe-swiftshader'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1600, height: 1760 } });
    page.on('pageerror', (err) => console.error(err.message));
    for (const [name, render] of Object.entries({
      cover: () => window.paintTitle(1280, 720),
      portrait: () => window.paintTitle(600, 1200),
      quay: () => window.paintQuay(),
      west: () => window.paintWest(),
      island: () => window.paintFinal(),
      wake: () => window.paintSequence('wake'),
      doorstep: () => window.paintSequence('doorstep'),
      boarding: () => window.paintSequence('boarding'),
      voyage: () => window.paintSequence('voyage'),
      room: () => window.paintSequence('room'),
      bank: () => window.paintPort(-14),
      lanes: () => window.paintLanes(),
      harbour: () => window.paintPort(22),
      outer: () => window.paintPort(58),
      ridge: () => window.paintRidge(),
      heights: () => window.paintHeights(),
      props: () => window.paintProps(),
      locals: () => window.paintNeighbours(),
      actors: () => window.paintAtlas(),
      poses: () => window.paintPoses(),
      porch: () => window.paintPorch(),
    })) {
      if (process.argv.length > 2 && !process.argv.slice(2).includes(name)) continue;
      // Each plate changes lighting, visibility and camera state in its own scene.
      await page.goto('about:blank');
      await page.addScriptTag({ content: bundle.outputFiles[0].text });
      const buffer = Buffer.from(await page.evaluate(render), 'base64');
      await writeFile((name === 'poses' ? 'src/' : 'public/') + name + '.webp', buffer);
      console.log(name, buffer.length);
    }
  } finally {
    await browser.close();
  }
}
bakeAssets().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
