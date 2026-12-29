// Sample the rendered camera path at both frame cadences. Ticks stay at 60 Hz.
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { Harbour } from '../src/game.js';
import { birdVisit } from '../src/checkpoint.js';
import { eastCamera } from '../src/direction.js';
import { run, wait } from '../tests/port-route.js';
import { causeway } from '../src/living-shore.js';

const tape = JSON.parse(
  execFileSync(process.execPath, ['tools/route-11.mjs', '--stories', '--tram', '--flight', '--tape'], {
    maxBuffer: 16777216,
  }),
);
const game = new Harbour();
const screens = [
  [844, 390],
  [390, 844],
  [360, 812],
];
const frames = [];
let drop;
for (const [x, z, b] of tape) {
  if (b) game.bark();
  const letter = game.folk.letter;
  game.tick(x, z);
  game.events.length = 0;
  if (game.phase !== 'port') continue;
  if (letter === 2 && game.folk.letter === 5) drop = frames.length;
  if (!drop || frames.length <= drop + 84) frames.push(screens.map(([w, h]) => eastCamera(game, w / h)));
}
assert.ok(drop > 100 && frames.length >= drop + 84);
const stats = [];
function report(name, shots) {
  for (const stride of [1, 2]) {
    const peaks = { x: 0, z: 0, h: 0 };
    for (let i = stride; i < shots.length; i++)
      for (const key of Object.keys(peaks)) {
        const delta = Math.abs(shots[i][key] - shots[i - stride][key]);
        assert.ok(delta < stride * 0.5, name + ' ' + i + ' ' + key + ' ' + delta);
        peaks[key] = Math.max(peaks[key], +delta.toFixed(5));
      }
    stats.push({ name, hz: 60 / stride, ticks: shots.length - 1, ...peaks });
  }
}
for (const [index, [w, h]] of screens.entries()) {
  report(
    'Maya ' + w + 'x' + h,
    frames.slice(drop - 84).map((row) => row[index]),
  );
  const g = birdVisit();
  run(g, 38, 19.55);
  const tick = g.tick.bind(g);
  const shots = [];
  g.tick = (...args) => {
    tick(...args);
    g.events = [];
    shots.push(eastCamera(g, w / h));
  };
  for (const route of [causeway.slice().reverse(), causeway]) {
    for (const [x, z] of route) {
      run(g, x, z);
      if (x === 24.05) wait(g, 0.47);
    }
    assert.ok(Math.hypot(g.dog.x - route.at(-1)[0], g.dog.z - route.at(-1)[1]) < 0.045);
    wait(g, 0.51);
  }
  report('Island and back ' + w + 'x' + h, shots);
}
console.log(JSON.stringify(stats, null, 2));
