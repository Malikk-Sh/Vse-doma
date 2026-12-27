import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { upper, lower } from '../src/shore.js';
// Compare flood fills in metres (the same open bakery gate and unflooded
// play space). Try real, sub-stepped input on the current yard layout.
async function measure(dir) {
  const mod = (name) => import(pathToFileURL(resolve(dir, 'src/' + name + '.js')));
  const { Harbour } = await mod('game');
  const { nodes, portMove } = await mod('port');
  const { walkable } = await mod('town');
  const g = new Harbour('quay');
  g.enter('port');
  const origin = nodes[0].x,
    step = 0.25,
    key = (x, z) => Math.round(x / step) * 1000 + Math.round(z / step);
  function open(x, z) {
    if (x - origin <= 5.81) return walkable(x - origin, z, true);
    const d = g.dog;
    Object.assign(d, { x, z: z - 0.02 });
    portMove(g, 0, 1, 0.02 / 4.75);
    return Math.abs(d.z - z) < 1e-6;
  }
  function fill(start, valid) {
    const queue = [start],
      seen = new Set(),
      size = [0, 0];
    for (let i = 0; i < queue.length; i++) {
      const [x, z] = queue[i];
      const k = key(x, z);
      if (seen.has(k)) continue;
      seen.add(k);
      if (!valid(x, z)) continue;
      size[+(z < -20)] += step * step;
      for (const [a, b] of [
        [step, 0],
        [-step, 0],
        [0, step],
        [0, -step],
      ])
        queue.push([x + a, z + b]);
    }
    return size;
  }
  const [main, tram] = fill([origin, 2.5], open);
  g.enter('rescue');
  const [cape] = fill([57.5, 2.5], open);
  return { main, tram, cape, total: main + tram + cape };
}
async function shortest(top) {
  const { coastClear, MARKET } = await import('../src/shore.js');
  const { deck } = await import('../src/terrain.js');
  const D = 0.25,
    W = 176,
    H = 120;
  const key = (x, z) => Math.round((x + 22) / D) + W * Math.round((z + 16) / D);
  const open = (x, z) => coastClear(x, z) && (x < -12.5 || x > 3.6 || (top ? z < -0.5 : z > 0.5));
  const dist = new Float64Array(W * H).fill(Infinity);
  const start = key(MARKET, 2.5);
  dist[start] = 0;
  const queue = [start],
    next = new Set(queue);
  const end = key(17, 2.5);
  for (let i = 0; i < queue.length; i++) {
    const id = queue[i];
    next.delete(id);
    const x = (id % W) * D - 22,
      z = Math.floor(id / W) * D - 16;
    for (let dx = -1; dx <= 1; dx++)
      for (let dz = -1; dz <= 1; dz++) {
        if (!dx && !dz) continue;
        const a = x + dx * D,
          b = z + dz * D,
          j = key(a, b);
        const d = dist[id] + D * Math.hypot(dx, dz);
        if (
          j < 0 ||
          j >= dist.length ||
          d >= dist[j] - 1e-7 ||
          a > 18 ||
          !open(a, b) ||
          !open((a + x) / 2, (b + z) / 2)
        )
          continue;
        dist[j] = d;
        if (!next.has(j)) {
          queue.push(j);
          next.add(j);
        }
      }
  }
  const lane = top ? upper : lower;
  const route = lane.slice(1).reduce((s, [x, z], i) => s + Math.hypot(x - lane[i][0], z - lane[i][1]), 0);
  return {
    shortest: dist[end],
    seconds: dist[end] / 4.75,
    route,
    height: Math.max(...lane.map(([x, z]) => deck(x, z))),
  };
}
const old = process.argv[2] && (await measure(process.argv[2])),
  now = await measure('.');
console.log({
  old,
  now,
  growth: old && (now.total / old.total - 1) * 100,
  lower: await shortest(false),
  upper: await shortest(true),
});
