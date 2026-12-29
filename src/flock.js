// Fixed anchor, sweep along the waterfront, depth, perch height and period.
// Each lap has a short rest, push-off, alternating wing beats and a long glide.
const roosts = [
  [13, -2, 14, -5, 4.38, 17],
  [35, -1, 13, -4, 4.8, 15],
  [9.07, 22.26, 11, -7, 5.32, 16],
  [42, 17, -10, -5, 4.15, 13],
  [-28, -5, 13, -4, 3.84, 16],
  [-15, -5, 9, -3, 3.8, 13],
  [-25, -7, 11, -4, 4.35, 19],
];
export function seabird(time, i) {
  const [x, z, r, b, y, T] = roosts[i];
  const a = (time / T + i * 0.217) % 1;
  const u = Math.min(1, a / 0.935);
  // Integrate an eased velocity, preserving the tangent across the seam.
  const s = u < 0.1 ? 5 * u * u : u > 0.9 ? 0.9 - 5 * (1 - u) ** 2 : u - 0.05;
  const theta = (s * Math.PI * 2) / 0.9;
  return {
    x: x + r * Math.sin(theta),
    z: z + b * (1 - Math.cos(theta)),
    y: y + 2.25 * Math.sin(theta * 0.5) + 0.28 * Math.sin(theta * 3),
    yaw: Math.atan2(r * Math.cos(theta), b * Math.sin(theta)),
    flap: u < 1 && (u < 0.22 || u > 0.89 || Math.sin(theta * 3) > 0.62),
  };
}
export function placeBird(bird, t, i) {
  const a = seabird(t, i);
  bird.root.position.set(a.x, a.y, a.z);
  bird.root.rotation.y = a.yaw;
  bird.flap(t * 0.87 + i, a.flap);
}
