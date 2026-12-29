// Loft the planks from the same stations in both renderers. Each section
// gives distance from stem, half-beam, keel and gunwale, in metres.
export const ribs = [
  [-0.18, 0.042, 1.14, 1.95],
  [0.42, 0.46, 0.99, 1.78],
  [1.04, 0.81, 0.88, 1.61],
  [1.76, 1.02, 0.76, 1.53],
  [2.28, 1.137, 0.57, 1.46],
  [2.99, 1.195, 0.06, 1.42],
  [4.12, 1.2, 0.036, 1.373],
  [5.28, 1.11, 0.041, 1.367],
  [6.26, 0.953, 0.16, 1.409],
  [6.7, 0.868, 0.29, 1.477],
];
export const hullPaint = [0x472737, 0xb45639, 0x114452, 0x12646b, 0x197c78, 0xffefd0, 0x0d4c57, 0xbe7941];
export const plank = [0, 0.16, 0.29, 0.45, 0.65, 0.76, 0.875, 0.943, 1];
export function rib([x, w, keel, h], s, k) {
  const u = plank[k];
  return [
    x + (1 - u) * (x < 1.6 ? 0.27 : x > 6 ? -0.12 : 0),
    keel + (h - keel) * u,
    s * w * [0.11, 0.43, 0.69, 0.88, 0.973, 1, 1.015, 1, 1.04][k],
  ];
}
export function hullPanels(emit) {
  for (let i = 1; i < ribs.length; i++) {
    const a = ribs[i - 1],
      b = ribs[i];
    const band = i === 3;
    for (const s of [-1, 1]) {
      for (let k = 0; k < 8; k++) {
        const v = [rib(a, s, k), rib(b, s, k), rib(b, s, k + 1), rib(a, s, k + 1)];
        emit(band && k >= 2 ? 0xfff5dc : hullPaint[k], s > 0 ? v : v.reverse());
      }
    }
    for (const k of [0, 8]) {
      const v = [rib(a, 1, k), rib(b, 1, k), rib(b, -1, k), rib(a, -1, k)];
      emit(!k ? 0x4e2d38 : band ? 0xfff3d9 : i % 2 ? 0xa05d32 : 0xba7244, k ? v : v.reverse());
    }
  }
  for (const s of [-1, 1]) {
    const end = s > 0 ? ribs.at(-1) : ribs[0];
    for (let k = 0; k < 8; k++) {
      const v = [rib(end, 1, k), rib(end, -1, k), rib(end, -1, k + 1), rib(end, 1, k + 1)];
      emit(hullPaint[k], s > 0 ? v : v.reverse());
    }
  }
}
