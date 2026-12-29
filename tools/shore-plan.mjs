// Run from the checkout being surveyed (including an unmodified Stage 11).
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const src = (file) => import(pathToFileURL(resolve('src', file + '.js')));
const { Harbour } = await src('game');
const { nodes, passable, portMove } = await src('port');
const { deck } = await src('terrain');
const g = new Harbour('quay');
g.enter('port');
const area = [-2, -1, 46, 34],
  step = 0.1;
const paths = ['', '', '', ''];
const palette = ['#e9b46b', '#c79e5b', '#9caa60', '#668650'];
const svg = [
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 -10 460 340"><rect x="-20" y="-10" width="460" height="340" fill="#184557"/>',
];
let n = 0;
function sample(x, z) {
  if (!passable(x, z)) return -1;
  // Test inward motion from all four sides. The live collision pass also
  // resolves the cabin and its moving footprint, unlike passable() alone.
  for (const [dx, dz] of [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ]) {
    Object.assign(g.dog, { x: x - dx * 0.049, z: z - dz * 0.049 });
    portMove(g, dx, dz, 0.049 / 4.75);
    if (Math.hypot(g.dog.x - x, g.dog.z - z) > 0.0001) return -1;
  }
  n++;
  return Math.min(3, Math.max(0, Math.ceil((deck(x, z) - 0.1) / 0.79)));
}
for (let j = area[1] * 10; j < (area[1] + area[3]) * 10; j++) {
  let a = -1,
    left = 0;
  for (let i = area[0] * 10; i <= (area[0] + area[2]) * 10; i++) {
    const k = i === 440 ? -1 : sample((i + 0.5) * step, (j + 0.5) * step);
    if (a === k) continue;
    if (a >= 0) paths[a] += 'M' + left + ' ' + j + 'h' + (i - left) + 'v1H' + left + 'z';
    left = i;
    a = k;
  }
}
paths.forEach((s, i) =>
  svg.push('<path shape-rendering="crispEdges" fill="' + palette[i] + '" d="' + s + '"/>'),
);
for (let i = 0; i < 42; i += 5)
  svg.push('<path d="M' + i * 10 + ' -10v340" stroke="#fff" opacity=".1" stroke-width=".6"/>');
for (const i of [1, 4, 5]) {
  const p = nodes[i];
  svg.push(
    '<g transform="translate(' +
      p.x * 10 +
      ' ' +
      p.z * 10 +
      ')"><circle r="8" fill="#442e2e" stroke="#fff1d2"/><text y="3.3" text-anchor="middle" fill="#fff1d2" font-family="sans-serif" font-size="9" font-weight="bold">' +
      ['', 'Р', '', '', 'В', 'О'][i] +
      '</text></g>',
  );
}
svg.push(
  '<path d="M364 305v5h50v-5" fill="none" stroke="#fff1d2" stroke-width="1.7"/><text x="389" y="302" text-anchor="middle" fill="#fff1d2" font-family="sans-serif" font-size="10">5 м</text></svg>',
);
console.error(n, 'samples');
console.log(svg.join(''));
