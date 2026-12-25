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
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    for (const [name, render] of Object.entries({
      cover: () => window.paintTitle(1280, 720),
      portrait: () => window.paintTitle(600, 1200),
      quay: () => window.paintQuay(),
      island: () => window.paintFinal(),
      actors: () => window.paintAtlas(),
    })) {
      const buffer = Buffer.from(await page.evaluate(render), 'base64');
      await writeFile('public/' + name + '.webp', buffer);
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
