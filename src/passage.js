import { smooth } from './motion.js';
export const cord = { x: 6.45, ends: [0.78, 4.32], sag: 0.86, top: 0.998, radius: 0.047 };
export const hitsPost = (x, z) =>
  Math.abs(x - cord.x) < 0.45 && cord.ends.some((v) => Math.hypot(x - cord.x, z - v) < 0.45);
export function duckAt(x, z) {
  if (z < cord.ends[0] || z > cord.ends[1]) return 0;
  return smooth((1.24 - Math.abs(x - cord.x)) / 0.59);
}
