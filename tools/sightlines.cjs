// Development only. Use the actual perspective camera and animated scene,
// but skip the GPU draw for this geometric test. Run with Playwright as
// for geometry.cjs. Route samples complement, and do not replace, frames.cjs.
const { chromium } = require('playwright');
const { buildSync } = require('esbuild');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const view = readFileSync('src/view.js', 'utf8');
const selector = 'return { render, onEvent, dispose };';
assert.ok(view.includes(selector), 'Update the diagnostic when the view interface changes');

function trace(mode) {
  const beaches = mode === 'beaches',
    birds = mode === 'birds';
  const canvas = document.body.appendChild(document.createElement('canvas'));
  document.body.style.margin = '0';
  const rig = createView(canvas);
  const { camera, dog, scene } = rig;
  const g = new Harbour('quay');
  g.enter('port');
  Object.assign(g, { age: 3, time: 13.45, water: 0.54 });
  Object.assign(g.folk, { letter: 1, lostAt: 2 });
  rig.renderer.render = () => {
    scene.updateMatrixWorld();
    camera.updateMatrixWorld();
  };
  const ray = new T.Raycaster(),
    point = new T.Vector3(),
    dir = new T.Vector3();
  const failures = {};
  let samples = 0,
    blocked = 0;
  function check(width, name, x, z, speed, dx, dz) {
    Object.assign(g.dog, {
      x,
      z,
      speed: Math.abs(speed),
      yaw: Math.atan2(dx * (speed || 1), dz * (speed || 1)),
    });
    g.port.leadX = speed * dx;
    g.port.leadZ = speed * dz;
    rig.render(g, false, g.time, 1);
    samples++;
    dog.root.visible = false;
    point.copy(dog.root.position);
    point.y += 0.36 - 0.16 * Math.max(crouch(x, z), duck(g));
    dir.subVectors(point, camera.position);
    ray.far = dir.length() - 0.048;
    ray.set(camera.position, dir.normalize());
    const hits = [];
    scene.traverseVisible((o) => {
      if (o.isMesh && o.material.visible && !(o.material.transparent && o.material.opacity < 0.65)) {
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        ray.intersectObject(o, false, hits);
      }
    });
    dog.root.visible = true;
    point.project(camera);
    if (!hits.length && Math.max(Math.abs(point.x), Math.abs(point.y), Math.abs(point.z)) < 1) return;
    blocked++;
    const key = name + ' / ' + width;
    const first = hits[0]?.point;
    const hit = first ? first.toArray().map((n) => +n.toFixed(2)) : 'off screen';
    failures[key] ??= { count: 0, first: { x: +x.toFixed(2), z: +z.toFixed(2), speed, hit } };
    failures[key].count++;
    if (mode === 'shore' && speed === 1)
      (failures[key].rays ??= []).push([+x.toFixed(2), +z.toFixed(2), hit]);
  }
  for (const [w, h] of [[844, 390], [390, 844], ...(mode === 'shore' ? [[360, 812]] : [])]) {
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    if (mode === 'shore') g.port = new Harbour('quay').port;
    const paths =
      mode === 'shore'
        ? {
            terrace,
            slipway,
            stairs,
            causeway,
            nook,
            cargoRoute: [
              [10, 26],
              [5.45, 26],
              [5.45, 23.91],
              [10, 24.75],
              [10, 22.6],
              [15.36, 22.6],
              [15.36, 28.43],
            ],
          }
        : beaches
          ? Object.fromEntries(spits.map((q) => [q.name, q.path]))
          : birds
            ? {
                ridge: northPath,
                lagoon: southPath,
                nest: [
                  [31.18, 19.55],
                  [34.8, 17.4],
                  [36.8, 22.29],
                  [40.5, 22.62],
                  [41.44, 18.45],
                  [43.4, 18.42],
                ],
              }
            : { upper, lower, cut, ...alleys };
    for (const [name, path] of Object.entries(paths)) {
      if (mode === 'shore' && name === 'cargoRoute') {
        // No approach through the stationary cargo. Test lane occupancy
        // as the stepped route opens after the crane takes the load.
        g.port.crates[0].done = true;
        g.port.craneStart = 0;
        g.port.yard.stage = 'lit';
        g.port.yard.x = 8.8;
        g.port.yard.z = 28.43;
      }
      if (beaches) {
        const { west } = spits.find((q) => q.name === name);
        g.phase = west ? 'walk' : name === 'Горячий ключ' ? 'rescue' : 'port';
        g.port.east = false;
      }
      for (let i = 1; i < path.length; i++) {
        const a = path[i - 1],
          b = path[i],
          length = Math.hypot(a[0] - b[0], a[1] - b[1]);
        const dx = (b[0] - a[0]) / length,
          dz = (b[1] - a[1]) / length;
        for (let distance = 0; distance < length; distance += 0.37)
          for (const speed of [1, -1, 0])
            check(w, name, a[0] + dx * distance, a[1] + dz * distance, speed, dx, dz);
      }
    }
  }
  return { samples, blocked, failures };
}
const js = buildSync({
  stdin: {
    resolveDir: join(process.cwd(), 'src'),
    contents:
      view.replace(selector, 'return {render, camera, scene, renderer, dog};') +
      `
    import {Harbour} from './game.js';
    import {terrace,slipway,stairs,causeway,nook} from './living-shore.js';
    import {northPath,southPath} from './rookery.js';
    import {lower,upper,alleys,cut,spits} from './shore.js';
    window.trace=${trace};
  `,
  },
  write: false,
  bundle: true,
  loader: { '.webp': 'dataurl', '.mp3': 'dataurl' },
}).outputFiles[0].text;
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  });
  try {
    const page = await browser.newPage();
    await page.addScriptTag({ content: js });
    const result = await page.evaluate(
      (beaches) => window.trace(beaches),
      process.argv.includes('--shore')
        ? 'shore'
        : process.argv.includes('--beaches')
          ? 'beaches'
          : process.argv.includes('--birds')
            ? 'birds'
            : 'roads',
    );
    console.log(JSON.stringify(result, null, 2));
    assert.ok(result.samples > 0);
    assert.equal(result.blocked, 0, 'Opaque geometry hides the torso, or the dog is out of frame');
  } finally {
    await browser.close();
  }
})();
