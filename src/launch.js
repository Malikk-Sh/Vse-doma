import { shipPoint, boots, underBow, carpenter } from './living-shore.js';
import { smooth } from './motion.js';
import { mix } from './math.js';

// The winch is driven by the harbour clock, never a renderer or a timeout.
// An old save has an earned light but no active launch.
export function launchAge(g) {
  return !g.port.finished[2] ? -1 : g.port.launchAt == null ? 40 : g.time - g.port.launchAt;
}
export const contact = 2.12;
export function duck(g) {
  return (1 - smooth((launchAge(g) - 0.58) / 0.72)) * underBow(g.dog.x, g.dog.z);
}
export const stopman = shipPoint(3.43, 1.57);
export const gust = (t, lag = 0) => 0.72 * Math.sin(t * 2.56 - lag) + 0.28 * Math.sin(t * 5.45 - lag * 1.94);
export function launchPose(g, t = g.time) {
  const a = launchAge(g),
    free = smooth((a - 0.08) / 0.49),
    wet = smooth((a - contact) / 0.78);
  const sea = -0.504 + 0.513 * g.water;
  const wave = a > contact ? Math.min(1, (a - contact) / 1.69) : 0;
  const drift = Math.max(0, a - contact);
  const k = Math.max(0, Math.min(1, (a - 0.53) / 2.74));
  const travel =
    7.06 * (k * k * (2.62 - 1.24 * k - 0.38 * k * k)) +
    wet * (0.21 * Math.sin(3.83 * drift) * Math.exp(-drift * 0.65) + 0.08 * Math.sin(1.42 * t));
  const rock = wet * (0.042 * Math.sin(2.94 * t) + 0.198 * Math.sin(drift * 6.92) * Math.exp(-drift * 0.97));
  // End the slide when the keel first reaches the actual tide level.
  const fall = (0.666 - sea) * Math.min(1, travel / 4.197);

  const y = mix(0.63 - fall, sea - 0.384 + rock, wet);
  const roll = wet * 0.047 * gust(t, 1.4);
  const bird = smooth((a - 0.67) / 1.58);
  return {
    travel,
    y,
    sea,
    rock,
    roll,
    free,
    wet,
    wave,
    wake: shipPoint(9.6, 0),
    gull: {
      s: mix(4.86, 3.04, bird),
      u: mix(-0.93, 1.04, bird),
      y: mix(2.05 - fall, 0.81, bird) + 1.77 * Math.sin(Math.PI * bird),
      wing: Math.sin(Math.PI * bird),
    },
    ...shipPoint(travel),
  };
}
export function benchPose(g) {
  const t = g.time;
  const near = Math.hypot(g.dog.x - carpenter.x, g.dog.z - carpenter.z);
  const glance = smooth((4.16 - near) / 2.21) * (1 - smooth(g.dog.speed * 1.72));
  const stroke = (lag) => smooth(0.5 + 0.5 * Math.sin(2.86 * t - lag));
  const haul = stroke(0) * (1 - 0.59 * glance);
  const rise = stroke(0.67) * (1 - 0.59 * glance);
  const facing = Math.atan2(g.dog.x - carpenter.x, g.dog.z - carpenter.z);
  return { haul, rise, glance, facing, sway: 0.081 * Math.sin(t * 4.29 - 0.37) };
}
export function bootSwing(g, i) {
  const a = g.time - (g.port.rattleAt ?? -8) - i * 0.16;
  return a < 0 || a > 2 ? 0 : (i ? -0.72 : 0.49) * Math.sin(a * 14.64) * Math.exp(-a * 2.14);
}
export function tickLaunch(g, dt) {
  const age = launchAge(g);
  if (age >= 0.48 && age - dt < 0.48) g.emit('chock', stopman);
  if (age >= contact && age - dt < contact) g.emit('launch', shipPoint(9.64));
  const kick = g.time - (g.port.rattleAt ?? -8);
  if (kick >= 0.24 && kick - dt < 0.24) g.emit('sole', boots);
}
