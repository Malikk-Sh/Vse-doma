import { smooth } from './motion.js';
import { hitsPost, duckAt } from './passage.js';

// Metres, harbour datum. The prologue and the return use lighthouse-local
// coordinates so the choreography of three walking houses is independent of
// the length of the shore. Only the common market changes reference frame.
export const MARKET = -18,
  JOIN = MARKET + 5.81;
export const eastern = (g) =>
  ['port', 'sail', 'signal', 'rescue'].includes(g.phase) ||
  (g.phase === 'sailhome' && g.age < 4.4) ||
  (g.phase === 'walk' && (g.port.east || g.dog.x > 5.81));
export const shed = { x: 7.43, z: -0.56 },
  cloth = { x: 7.24, z: 0.38 },
  gate = { x: -11.94, z: -1.55 };
export const lower = [
  [MARKET, 2.55, 2],
  [-12.6, 2.55, 1.52],
  [-9.3, 2.65, 1.58],
  [-5, 3.54, 1.94],
  [-3.4, 3.83, 1.56],
  [1.24, 2.57, 1.56],
  [4.3, 2.53, 2.46],
  [7.49, 2.46, 2],
  [9.88, 2.52, 1.63],
  [13.46, 2.55, 2.65],
  [17, 2.55, 3.21],
];
export const upper = [
  [MARKET, 2.55, 2],
  [-13.65, 0.31, 1.32],
  [-12, -1.55, 1.43],
  [-9.4, -2.61, 1.78],
  [-8.37, -6.47, 1.64],
  [-6.84, -9.68, 1.82],
  [-3.11, -11.1, 2.33],
  [0.92, -10.65, 2.63],
  [3.62, -8.71, 1.58],
  [4.67, -5.7, 1.76],
  [4.06, -2.54, 1.44],
  [4.3, 2.53, 2.29],
  ...lower.slice(7),
];
export const cut = [
  [3.69, -8.72, 1.28],
  [7.25, -8.16, 1.44],
  [9.06, -6.28, 1.48],
  [9.92, -2.31, 1.25],
  [9.88, 2.52, 1.42],
];
export const alleys = [
  [
    [10, -3.96, 1.51],
    [13.49, -4.59, 1.63],
    [16.95, -2.36, 1.46],
  ],
  [
    [17, -2.26, 1.45],
    [19.1, -3.9, 1.04],
    [21.5, -3.97, 0.92],
    [23.25, -2.47, 0.96],
    [24.35, 1.81, 1.35],
  ],
  [
    [17, 2.55, 3.45],
    [21.89, 2.7, 2.43],
    [24.55, 2.33, 1.45],
  ],
  [
    [21.62, 3.01, 1.85],
    [23.6, 5.84, 1.62],
    [26.24, 6.42, 1.32],
  ],
  [
    [13.38, 3.52, 2.8],
    [16.93, 6.77, 2.16],
    [20.56, 4.29, 1.87],
  ],
  [
    [15, 1.4, 1.77],
    [16.85, -2.7, 1.62],
  ],
  [
    [18.3, -1.12, 1.36],
    [18.88, 2.56, 1.71],
  ],
  [
    [4.46, 0.86, 1.52],
    [7.5, 0.38, 1.37],
    [9.91, 0.73, 1.51],
  ],
  [
    [-6.02, -10, 2.1],
    [-5, -12.47, 1.37],
    [-2.35, -13.1, 1.34],
  ],
  [
    [-0.46, -9.64, 1.75],
    [-2.64, -7.21, 1.42],
    [-0.35, -6.42, 1.33],
    [2.5, -8.01, 1.49],
  ],
];
export const roads = [lower, upper, cut, ...alleys];
// Effective half widths already exclude paw and body clearance.
export function clearance(roads, x, z) {
  let best = 99;
  for (const road of roads)
    for (let i = 1; i < road.length; i++) {
      const a = road[i - 1],
        b = road[i],
        dx = b[0] - a[0],
        dz = b[1] - a[1];
      const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
      const w = a[2] + t * (b[2] - a[2]);
      const u = x - a[0] - dx * t,
        v = z - a[1] - dz * t;
      if (Math.abs(u) > w + best || Math.abs(v) > w + best) continue;
      best = Math.min(best, Math.sqrt(u * u + v * v) - w);
    }
  return best;
}
export function bankHeight(x, z) {
  const hill = 1.98 * smooth((-z - 0.44) / 7.6) * smooth((x + 11.7) / 5.28);
  const descent = smooth((x - 3.85) / 4.15);
  const north = 1.6 * smooth((-z - 2.65) / 6.6);
  return hill * (1 - descent) + north * descent;
}
export const obstacles = [
  [gate.x, -3.02, 0.37, 0.38],
  [gate.x, -0.1, 0.38, 0.38],
  [-8.13, 0.14, 0.56, 0.52],
  [-5.48, -4.29, 1.58, 1.26],
  [0.41, -2.14, 1.88, 1.33],
  [-10.77, -4.55, 0.56, 0.52],
  [7.4, -1.16, 1.51, 1.01],
  [6.17, -0.47, 0.38, 0.84],
  [8.69, -0.47, 0.38, 0.84],
  [5.53, -0.42, 0.34, 0.47],
  [9.21, -0.57, 0.32, 0.49],
  [12.94, -1.864, 1.98, 1.37],
  [21.08, -1.966, 1.663, 1.33],
  [12.18, -0.21, 1.35, 0.42],
  [10.45, 1.06, 0.35, 0.37],
  [14.64, 5.72, 0.34, 0.32],
  [7.5, -5.25, 0.84, 0.83],
  [20.4, 6.97, 0.78, 0.42],
  [13.65, 6.97, 0.78, 0.42],
];
export function coastClear(x, z) {
  if (hitsPost(x - MARKET, z)) return false;
  // A diagonal deck has to be tested in its own axes. Both rails and
  // the ends of the bank follow the very same angle as the planks.
  if (x > -4.46 && x < 2.32 && z > 0.25) {
    const u = (x + 1.05) * Math.cos(0.265) - (z - 3.2) * Math.sin(0.265);
    const v = (x + 1.05) * Math.sin(0.265) + (z - 3.2) * Math.cos(0.265);
    if (Math.abs(u) < 2.57 && Math.abs(v) > 1.52) return false;
  }
  if (x <= JOIN)
    return (
      x >= MARKET - 5.81 && z >= -3.55 && z <= 4.25 && !(x > MARKET + 1.97 && x < MARKET + 4.98 && z < -2.04)
    );
  if (z < -4.37 && x >= 15 && x < 19) return false;
  if (x < -11.15 && !(Math.abs(z - 2.55) <= 1.53 || Math.abs(z - gate.z) < 1.17)) return false;
  if (obstacles.some(([u, v, w, h]) => Math.abs(x - u) < w && Math.abs(z - v) < h)) return false;
  return clearance(roads, x, z) <= 0;
}
export const crouch = (x, z) =>
  Math.max(
    duckAt(x - MARKET, z),
    smooth((1.45 - z) / 1.01) * smooth((z + 2) / 1.3) * smooth((1.8 - Math.abs(x - shed.x)) / 0.7),
  );
export const shoreName = (d) =>
  d.x < JOIN
    ? 'Рыночная площадь'
    : d.x < 10
      ? d.z < -2
        ? 'Яблоневый сад'
        : d.x > 4
          ? 'Эллинг'
          : 'Нижняя улица'
      : d.x < 27.5
        ? 'Рыбацкая слобода'
        : 'Паромная';

// The three-quarter projection uses the same travelling gust as the 3D cloth.
export function clothesline(d, t, i) {
  const gust = smooth((-d.z - 4.45) / 3.48) * smooth((6.41 - Math.abs(d.x + 2.6)) / 2.1);
  const curl = 0.5 + 0.5 * Math.sin(t * 2.56 - i * 0.56);
  const x = -4.53 + 1.37 * i;
  return {
    x,
    y: 4.28 + 0.03 * (x + 2.48) ** 2,
    lift: -0.124 + 0.244 * curl + gust * (0.711 + 0.34 * curl),
    sway: (i - 1.5) * gust * 0.23 + 0.065 * Math.sin(t * 3 + i),
    gust,
  };
}
// Small secondary walks. First and last points are landings or a viewpoint.
// Height stays level across the workshop, optical circuit and bell targets.
export const spits = [
  {
    name: 'Станционный пляж',
    west: true,
    path: [
      [-27, 4.11, 1.19],
      [-27, 6.27, 1.41],
      [-29.16, 7.53, 1.62],
      [-31.67, 7.35, 1.47],
    ],
  },
  {
    name: 'Проявочная',
    west: true,
    path: [
      [-13.8, 4.23, 1.16],
      [-13.32, 6.44, 1.29],
      [-10.99, 7.24, 1.74],
      [-8.37, 7.38, 1.52],
    ],
  },
  {
    name: 'Зерновой двор',
    y: 1.6,
    path: [
      [12.51, -14.45, 1.33],
      [9.42, -14.38, 1.54],
      [7.38, -16.88, 1.87],
      [8.65, -18.4, 1.45],
      [10.22, -18.52, 1.14],
    ],
  },
  {
    name: 'Медная коса',
    y: 1.6,
    path: [
      [43, -14.45, 1.43],
      [46.49, -13.87, 1.46],
      [48.17, -11.72, 1.84],
      [46.74, -9.6, 1.41],
      [43.52, -10.51, 1.3],
    ],
  },
  {
    name: 'Смоляной спуск',
    path: [
      [12, 19.55, 1.4],
      [9.61, 19.68, 1.37],
      [7.02, 21.1, 1.74],
      [6.71, 23.88, 1.78],
      [10.67, 25.15, 1.71],
      [13.46, 23.51, 1.27],
    ],
  },
  {
    name: 'Птичья отмель',
    path: [
      [38.02, 23.55, 1.45],
      [37.99, 26.06, 1.48],
      [40.18, 27.47, 1.78],
      [43.02, 27.35, 1.86],
      [45.29, 25.26, 1.24],
      [43.67, 23.58, 1.25],
    ],
  },
  {
    name: 'Навес у парома',
    path: [
      [32.97, 2.52, 1.48],
      [30.4, 3.7, 1.27],
      [29.24, 6.75, 1.74],
      [30.2, 9.49, 1.66],
      [34.06, 9.48, 1.73],
      [35.76, 6.82, 1.24],
    ],
  },
  {
    name: 'Горячий ключ',
    path: [
      [60.12, 6.96, 1.37],
      [59.84, 9.09, 1.71],
      [62.83, 10.36, 1.8],
      [66.15, 9.62, 1.47],
      [66.55, 6.67, 1.19],
    ],
  },
];
for (const q of spits) {
  const a = q.path.map((v) => v[0]),
    b = q.path.map((v) => v[1]);
  q.left = Math.min(...a) - 2.5;
  q.right = Math.max(...a) + 2.5;
  q.top = Math.min(...b) - 2.5;
  q.bottom = Math.max(...b) + 2.5;
}
export function sideWalk(x, z, west = false) {
  return spits.find(
    (q) =>
      !!q.west === west &&
      x > q.left &&
      x < q.right &&
      z > q.top &&
      z < q.bottom &&
      clearance([q.path], x, z) <= 0,
  );
}
