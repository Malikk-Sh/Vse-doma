import { deck, NORTH, Z } from './terrain.js';

// A striped strip of oilcloth on the second post of each approach.
// Successive seams feel the same gust with a short delay, at constant length.
const z = (NORTH + Z) / 2 - 1.06;
export const pennants = [17, 38].map((x, i) => ({
  x: x + 1.814,
  y: deck(x, z) + 1.55,
  z,
  ink: i ? 0x12737c : 0xed4026,
}));
export const panels = 6;
export function flyPennant(flag, t, quad) {
  let x = flag.x,
    y = flag.y,
    z = flag.z,
    h = 0.175;
  const phase = t * 4.3 + flag.x * 0.25;
  for (let i = 0; i < panels; i++) {
    const u = (i + 1) / panels;
    const dy = 0.018 + u * (0.059 * Math.sin(phase - i * 1.16) + 0.035 * Math.sin(t * 2.85 - i * 0.38));
    const dz = 0.054 + 0.071 * Math.sin(phase * 0.47 - 0.68 * i);
    const dx = Math.sqrt(0.243 ** 2 - dz * dz - dy * dy);
    const next = 0.175 - 0.073 * u;
    quad(x, y, z, h, x + dx, y + dy, z + dz, next, i % 2 ? 0xffefcd : flag.ink);
    h = next;
    x += dx;
    y += dy;
    z += dz;
  }
}
