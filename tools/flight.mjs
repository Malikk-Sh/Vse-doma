// Coordinates in the east-facing port datum. Feed the original input tape
// until the actual handover from the two houses into the signal phase.
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { Harbour } from '../src/game.js';
import { eastCamera } from '../src/direction.js';
import { INSPECT } from '../src/port.js';

const g = new Harbour();
const tape = JSON.parse(execFileSync(process.execPath, ['tools/route-10.mjs', '--stories', '--tape']));
for (const [x, z, bark] of tape) {
  if (bark) g.bark();
  g.tick(x, z);
  g.events.length = 0;
  if (g.phase === 'signal') break;
}
assert.equal(g.phase, 'signal');
console.log('hz,time,x,y,z,pitch,yaw,h,eyeX,eyeY,eyeZ');
for (const hz of [30, 60]) {
  for (let frame = 0; frame <= Math.round(INSPECT * hz); frame++) {
    g.age = frame / hz;
    const { x, y, z, pitch, yaw, h } = eastCamera(g, 844 / 390);
    const r = Math.max(9, h * 1.33 + 5.73),
      a = r * Math.cos(pitch);
    const row = [
      g.age,
      x,
      y,
      z,
      pitch,
      yaw,
      h,
      x + a * Math.sin(yaw),
      y + r * Math.sin(pitch),
      z + a * Math.cos(yaw),
    ];
    console.log(hz + ',' + row.map((v) => v.toFixed(5)).join(','));
  }
}
