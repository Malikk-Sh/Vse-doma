import { travel } from './port-route.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { Harbour, DT } from '../src/game.js';
import { nodes, passable, vanes, bells, Z, route, portTarget, hears, ferry } from '../src/port.js';
import { deck, slope, RISE, NORTH, LIP, TOE, footing, cutter, pawCorrection } from '../src/terrain.js';
import { trumpets, viewAcross, replyLight } from '../src/lookout.js';
import { pennants, flyPennant, panels } from '../src/pennants.js';
import { eastCamera, acrossCamera, cameraMask } from '../src/direction.js';
import { projection } from '../src/panorama.js';
import { checkpoints } from '../src/checkpoint.js';
import { locked } from '../src/story.js';
import { wait, run, bark, mill, crane, birds } from './port-route.js';

function port() {
  const g = new Harbour('quay');
  g.enter('port');
  g.age = 3;
  for (const h of g.houses) h.mode = 'safe';
  return g;
}
function ridge(i = 0) {
  const g = port();
  run(g, 17, Z);
  run(g, 17, NORTH);
  run(g, trumpets[i].x, NORTH);
  return g;
}
const screens = [360 / 800, 390 / 844, 1, 16 / 9, 844 / 390, 2.4];
test('Height and first derivative agree at every join. Other piers and ferry remain at sea level', () => {
  const epsilon = 1e-5;
  for (const x of [17, 38]) {
    assert.equal(deck(x, TOE), 0);
    assert.equal(deck(x, LIP), RISE);
    assert.ok(Math.abs(deck(x, (LIP + TOE) / 2) - RISE * 0.5) < 1e-12);
    for (let i = 0; i < 1000; i++) {
      const z = Z - (17 * i) / 999,
        grad = slope(x, z);
      assert.ok(grad <= 0 && grad > -0.3);
      const measured = (deck(x, z + epsilon) - deck(x, z - epsilon)) / (2 * epsilon);
      assert.ok(Math.abs(grad - measured) < 1e-5);
      assert.equal(deck(x - 1.6, z), deck(x + 1.6, z));
    }
    for (const z of [TOE, LIP]) {
      assert.equal(slope(x, z), 0);
      assert.ok(Math.abs(slope(x, z + epsilon) - slope(x, z - epsilon)) < 1e-5);
    }
  }
  for (const pos of [...vanes, ...bells, nodes[2], nodes[3]]) assert.equal(deck(pos.x, pos.z), 1.6);
  for (const pos of [nodes[0], nodes[1], ...nodes.slice(4), ferry(port()), { x: nodes[0].x, z: -11 }])
    assert.equal(deck(pos.x, pos.z), 0);
  for (let x = 17; x < 38; x += 0.05) {
    assert.equal(deck(x, NORTH), RISE);
    assert.ok(passable(x, NORTH));
  }
});

test('Run both ways in both lanes, reverse mid-slope, push each rail. No extra jump or change of gait distance', () => {
  for (const x of [17, 38]) {
    const g = port();
    run(g, x, Z);
    for (const dir of [-1, 1]) {
      const z0 = g.dog.z,
        destination = dir < 0 ? NORTH : Z;
      for (let j = 0; j < 90; j++) g.tick(0, dir);
      const middle = g.dog.z;
      assert.ok(Math.abs(middle - z0 - 90 * dir * 4.75 * DT) < 1e-9);
      assert.ok(footing(g.dog).climb * dir < -0.95);
      assert.ok(footing(g.dog).pitch > 0.26);
      g.tick(0, -dir);
      assert.ok(Math.abs(g.dog.z - middle + dir * 4.75 * DT) < 1e-10);
      for (const side of [1, -1]) {
        for (let i = 0; i < 50; i++) g.tick(side, 0);
        const offset = (g.dog.x - x) * side;
        assert.ok(offset > 1.51 && offset <= 1.6);
        assert.equal(passable(x + 1.61 * side, g.dog.z), false);
      }
      run(g, x, g.dog.z);
      run(g, x, destination);
      assert.equal(g.dog.height, undefined);
      assert.equal(footing(g.dog).pitch, 0);
    }
  }
});

test('Each ramp plank chord tracks the surface within six millimetres. Pennants are inextensible', () => {
  for (const x of [17, 38])
    for (let i = 0; i < 16; i++) {
      const step = 6.7 / 16;
      const z = NORTH + 5.15 + i * step;
      const chord = (deck(x, z) + deck(x, z + step)) / 2;
      assert.ok(Math.abs(chord - deck(x, z + step * 0.5)) < 0.006);
    }
  for (const flag of pennants)
    for (let t = 0; t < 10; t += 0.02) {
      let n = 0;
      flyPennant(flag, t, (x, y, z, h, a, b, c) => {
        n++;
        assert.ok(Math.abs(Math.hypot(x - a, y - b, z - c) - 0.243) < 1e-8);
        assert.ok(y - h > deck(x, z) + 0.74);
      });
      assert.equal(n, panels);
    }
});

test('A complete tack clears both ramps, the rock shoulders, the low quay and the inner skerry', () => {
  for (let t = 0; t < 42; t += DT) {
    const ship = cutter(t),
      c = Math.cos(ship.yaw),
      s = Math.sin(ship.yaw);
    for (let j = -1.49; j <= 1.5; j += 0.148)
      for (const k of [-0.43, 0.43]) {
        const x = ship.x + c * j + s * k,
          z = ship.z - s * j + c * k;
        assert.ok(x > 19.11 && x < 35.89);
        assert.ok(z > -7.94 && z < -2.85);
        assert.ok(Math.hypot(x - 25, z + 3.18) > 1.7);
        assert.equal(passable(x, z), false);
      }
  }
});

test('Every path from toe to crest keeps paws inside both frames without a camera cut on reversal', () => {
  for (const aspect of screens)
    for (const x of [17, 38])
      for (const offset of [-1.6, 0, 1.6]) {
        const g = port();
        Object.assign(g.dog, { x: x + offset, z: Z });
        let last;
        for (const [count, dir] of [
          [115, -1],
          [24, 1],
          [122, -1],
          [213, 1],
        ]) {
          for (let i = 0; i < count; i++) {
            g.tick(0, dir);
            const d = g.dog,
              y = deck(d.x, d.z),
              cam = eastCamera(g, aspect);
            const point = projection({ ...cam, distance: cam.h * 1.33 + 5.73 }, d.x, y, d.z);
            const v = point.y / cam.h + 0.5,
              u = point.x / (cam.h * aspect) + 0.5;
            const canvas = 0.5 + ((d.z - cam.z) * Math.sin(0.592) + (cam.y - y) * Math.cos(0.592)) / cam.h;
            assert.ok(u > 0.12 && u < 0.88 && v > 0.14 && v < 0.85 && canvas < 0.85 && canvas > 0.14);
            if (last) {
              assert.ok(Math.hypot(last.v - v, last.u - u) < 0.027);
              assert.ok(Math.abs(last.pitch - cam.pitch) < 0.022);
            }
            last = { v, u, pitch: cam.pitch };
          }
        }
      }
});

test('A trumpet has one local receiver, one distant reply, and never advances a light, lift or chick', () => {
  for (const [index, h] of trumpets.entries()) {
    const g = ridge(index),
      p = g.port;
    assert.ok(hears(g, portTarget(g)));
    assert.match(g.message, /рупор/);
    g.events.length = 0;
    g.bark();
    assert.equal(g.events[0].range, portTarget(g).reach);
    assert.equal(viewAcross(g), null);
    wait(g, 0.283);
    assert.ok(cameraMask(g) > 0.95);
    wait(g, 0.7);
    assert.equal(viewAcross(g), h.job);
    assert.ok(replyLight(g, h.job) > 0.27);
    assert.match(g.message, /отметить/);
    for (const aspect of screens) {
      const shot = acrossCamera(h.job, aspect);
      assert.deepEqual(eastCamera(g, aspect), shot);
      const pos = projection(shot, ...(index ? [42, 1, 16.95] : [4.831, 5.49, 22.26]));
      assert.ok(Math.abs(pos.x) < 0.47 * aspect * shot.h && Math.abs(pos.y) < 0.45 * shot.h);
    }
    wait(g, 6);
    assert.equal(g.events.filter((e) => e.type === 'distant').length, 1);
    assert.ok(!p.finished.some(Boolean) && p.chicks.every((b) => !b.found));
    assert.equal(p.yard.stage, 'cargo');
    assert.ok(!locked(g));
    const x = g.dog.x;
    g.tick(-1, 0);
    assert.equal(viewAcross(g), null);
    assert.ok(g.dog.x < x);
    assert.equal(p.waypoint, null);
    assert.equal(cameraMask(g), 0);
  }
});

test('A confirmed route follows real junctions, yields at the destination, and can be ignored', () => {
  for (const [i, h] of trumpets.entries()) {
    const g = ridge(i);
    bark(g, 1, 1.3);
    bark(g);
    assert.equal(g.port.waypoint, h.job);
    assert.deepEqual(route(g), i ? [3, 6, 5] : [2, 1, 4]);
    for (const k of route(g)) travel(g, k);
    assert.equal(g.port.waypoint, null);
    if (i) birds(g);
    else crane(g);
    assert.equal(g.port.finished[h.job], true);
  }
  const g = ridge(1);
  bark(g, 2);
  run(g, 17, NORTH);
  mill(g);
  assert.equal(g.port.waypoint, null);
  assert.equal(g.port.finished[3], false);
});

test('Only an unfinished destination survives reload. An unconfirmed view, timers and a forged index do not', () => {
  let raw = null;
  const store = () => ({ getItem: () => raw, setItem: (_, s) => (raw = s) });
  const g = ridge(),
    save = checkpoints(store);
  bark(g);
  save.update(g);
  assert.equal(save.restore().port.survey, null);
  assert.equal(save.restore().port.waypoint, null);
  bark(g);
  save.update(g);
  assert.equal(checkpoints(store).restore().port.waypoint, 2);
  for (const val of [-1, 99, 3.8, '2', 2]) {
    raw = JSON.stringify({ ...JSON.parse(raw), lights: [false, false, true, false], waypoint: val });
    assert.equal(checkpoints(store).restore().port.waypoint, null);
  }
});

test('Completed shores answer in the post-credits walk with no reactivation and no travel lock', () => {
  const g = ridge();
  g.port.finished.fill(true);
  g.enter('win');
  g.stroll();
  Object.assign(g.dog, { x: 25.52, z: NORTH });
  bark(g, 1, 1.22);
  assert.equal(g.phase, 'walk');
  assert.match(g.message, /флаг/);
  bark(g);
  assert.equal(g.port.survey, null);
  assert.equal(g.port.waypoint, null);
  assert.ok(g.port.finished.every(Boolean));
});

test('Paws stay on the curved joints at long stride, on the diagonal and while turned across the slope', () => {
  let max = 0;
  for (let z = LIP - 0.5; z < TOE + 0.52; z += 0.039)
    for (let yaw = 0; yaw < Math.PI * 2; yaw += Math.PI / 8) {
      const d = { x: 17, z, yaw },
        floor = footing(d);
      for (const side of [-0.087, 0.087])
        for (const along of [-0.415, 0.415]) {
          const alongZ = along * Math.cos(yaw) - side * Math.sin(yaw);
          const delta = pawCorrection(d, floor, side, along);
          const footZ = z + alongZ * Math.cos(floor.pitch) + delta * Math.sin(floor.pitch);
          const footY = floor.y - alongZ * Math.sin(floor.pitch) + delta * Math.cos(floor.pitch);
          max = Math.max(max, Math.abs(footY - deck(d.x, footZ)));
        }
    }
  assert.ok(max < 0.00002);
});

test('The signalwoman acknowledges the caller, keeps the load in place and leaves when the job is done', async () => {
  const { yardPose } = await import('../src/yard.js');
  const g = ridge();
  g.bark();
  wait(g, 0.36);
  assert.equal(yardPose(g).worker.yaw, 0);
  wait(g, 0.23);
  assert.ok(yardPose(g).worker.wave < 0.03);
  wait(g, 0.53);
  const pose = yardPose(g);
  assert.ok(pose.worker.yaw > 2.7 && pose.worker.wave > 1);
  assert.equal(pose.stage, 'cargo');
  assert.equal(g.port.watch.start, null);
  g.tick(-1, 0);
  assert.equal(yardPose(g).worker.yaw, 0);
});

test('A marked descent stays readable through the tower. A deliberate bark switches to the bell demonstration', () => {
  const g = ridge(1);
  bark(g, 2);
  run(g, 38, NORTH);
  wait(g, 1.9);
  assert.match(g.message, /Птичий остров.*↓/);
  assert.equal(g.port.listening, false);
  assert.ok(!g.events.some((e) => e.type === 'bell'));
  run(g, 38, bells[1].z);
  bark(g);
  assert.equal(g.port.waypoint, null);
  assert.ok(g.port.listening);
  wait(g, 3);
  assert.equal(g.port.listening, false);
  assert.equal(g.port.correct, 0);
  assert.equal(g.port.round, 0);
  assert.equal(g.events.filter((e) => e.type === 'bell').length, 2);
});
