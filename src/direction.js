import { isPort, Z, INSPECT, ferry, sector, nodes } from './port.js';
import { mix } from './math.js';
import { smooth } from './motion.js';
import { STATION } from './town.js';
import { WAKE, VOYAGE, knocks, doorway } from './story.js';

// The first and last views of the doorstep share the same lens and axis.
// Width is a safe frame for portrait, height is the landscape crop.
export function direct(g, aspect, base) {
  const a = g.age,
    p = g.phase;
  const shot = (x, y, z, pitch, yaw, width, height) => ({
    x,
    y,
    z,
    pitch,
    yaw,
    h: Math.max(height, width / aspect),
  });
  function dolly(to, k) {
    for (const axis in base) base[axis] = mix(base[axis], to[axis], k);
    return base;
  }
  if (isPort(g)) return eastCamera(g, aspect, base);
  const upright = smooth((1.21 - aspect) / 0.52);
  const low = shot(
    STATION - 0.34 - upright * 0.145,
    1.107,
    0.688,
    0.292,
    0.147,
    4.94 + upright * 0.512,
    3.907,
  );
  if (p === 'wake') {
    const dollyOut = smooth((a - 3.68) / (WAKE - 3.68));
    const reveal = 1 - smooth((a - 0.08) / 2.69);
    low.x += (0.168 - upright * 0.112) * reveal;
    low.z += 0.259 * reveal;
    low.y -= 0.638 * reveal;
    low.yaw += 0.247 * reveal;
    low.pitch -= 0.126 * reveal;
    low.h *= 1 - 0.568 * reveal;
    return dolly(low, 1 - dollyOut);
  }
  if (p === 'homeward' && g.folk.cat === 4 && g.dog.x < -24) {
    const shotAge = g.time - g.folk.last;
    if (shotAge < 2.61)
      return dolly(
        shot(STATION + 0.57, 0.99, 1.986, 0.317, -0.344, 6.1, 4.35),
        Math.sin((Math.PI * shotAge) / 2.61) ** 2,
      );
  }
  if (p === 'lookout') {
    const listen = smooth((a - 1.812) / 1.021);
    return dolly(shot(-0.624, 1.126, -9.443, 0.244, 0.268, 6.617, 4.823), listen);
  }
  if (p === 'back')
    return dolly(shot(-0.624, 1.126, -9.443, 0.244, 0.268, 6.617, 4.823), 1 - smooth(a / 1.76));
  if (doorway(g)) {
    if (p === 'board') {
      return blendShots(
        low,
        shot(STATION, 1.682, -0.516, 0.277, -0.176, 8.48, 5.677),
        smooth((a - 0.68) / 2.42),
      );
    }
    const progress = p === 'reply' ? smooth(a / 2.38) : 1;
    return dolly(low, progress);
  }
  if (p === 'voyage') {
    if (a < 3.06) {
      const u = smooth(a / 3.06);
      return shot(
        STATION - 0.744 * u,
        1.682 + 0.136 * u,
        -0.516 - 3.947 * u,
        0.277 - (aspect < 1 ? 0.04 : 0.159) * u,
        -0.176 - 0.193 * u,
        8.48 + 3.51 * u,
        5.677 + 1.328 * u,
      );
    }
    const u = smooth((a - 3.06) / (VOYAGE - 3.06));
    return shot(
      -6.46 + 2.31 * u,
      1.499,
      -9.73,
      aspect < 1 ? 0.328 : 0.19,
      -0.107,
      26.31 - 6.21 * u,
      13.69 - 2.2 * u,
    );
  }
  if (p === 'win') {
    const rock = 0.039 * Math.sin(a * 2.503);
    // The title lives at the left of wide screens. On tall screens it
    // moves above the group, leaving room for the barrel and the photo.
    const inset = smooth((aspect - 1.25) / 0.45);
    return shot(STATION - mix(0.318, 0.99, inset), 1.136 + rock, -2.14, 0.161, 0.08, 5.742, 4.26);
  }
  return base;
}

// Slide along the street at the dog's pace. Pull back before both houses
// move and leave room for the line they must reach.
export function streetLens(g, aspect, center, west, follow, widening) {
  const busy = g.phase === 'herd' || g.phase === 'bath' || g.phase === 'arrival';
  const close = (1 - follow) * (busy ? 0.22 : 0.63);
  const vertical = smooth((1.29 - aspect) / 0.63);
  const track = close * (0.45 + 0.55 * vertical);
  let x = mix(center, g.dog.x, track);
  if (g.phase === 'homeward' && g.folk.cat > 0) {
    const gap = Math.abs(g.dog.x - g.folk.kit.x);
    const focus = smooth((7.81 - gap) / 2.11) * smooth((gap - 1.07) / 2.43);
    x = mix(x, (g.dog.x + g.folk.kit.x) / 2, focus * (0.54 + 0.46 * vertical));
  }
  return {
    x,
    h: Math.max(
      (busy ? 8.36 : 7.77) + 0.35 * west + 0.68 * widening + 1.33 * follow,
      (13.47 - (busy ? 1.52 : 3.99) * vertical + follow * 1.5) / aspect,
    ),
    y: 0.43 + 0.42 * west + 0.091 * vertical,
    z:
      mix(-0.48 + 0.92 * west, g.dog.z, (busy ? 0.153 : 0.395) * (1 - follow)) -
      0.38 * widening -
      4.26 * follow,
    pitch: 0.579 + 0.042 * (busy ? 1 : 0) - 0.083 * west - 0.043 * vertical,
    yaw: west * 0.071 + 0.037 * (1 - west) * (1 - follow),
  };
}
function blendShots(from, to, t) {
  for (const axis in from) from[axis] = mix(from[axis], to[axis], t);
  return from;
}
export function cameraMask(g) {
  const a = g.age;
  if (g.phase === 'signal') return smooth((g.age - INSPECT + 0.54) / 0.54);
  if (g.phase === 'port') return 1 - smooth(g.age / 0.56);
  if (g.phase === 'sailhome') return 1 - smooth(Math.abs(g.age - 4.4) / 0.398);
  if (g.phase === 'wake') return 1 - smooth(a / 0.37);
  if (g.phase === 'voyage') return smooth((a - VOYAGE + 0.457) / 0.453);
  if (g.phase === 'win') return 1 - smooth(a / 0.454);
  return 0;
}
export function answer(g) {
  const pair = knocks[g.phase] || [];
  return pair.map((k) => g.age - k).filter((age) => age >= 0 && age < 0.768);
}

// Ease through each junction, keeping the whole puzzle on screen at the pier.
function rail(x, stops) {
  for (let i = 1; i < stops.length; i++)
    if (x <= stops[i]) {
      const a = stops[i - 1],
        b = stops[i];
      return mix(a, b, smooth((x - a - 2.2) / (b - a - 4.4)));
    }
  return stops.at(-1);
}
export function eastCamera(g, aspect, base) {
  const a = g.age,
    d = g.dog,
    p = g.port;
  const frame = (x, y, z, pitch, yaw, w, h) => ({ x, y, z, pitch, yaw, h: Math.max(h, w / aspect) });
  if (g.phase === 'signal') {
    if (a < 4.26) {
      const u = smooth(a / 4.66);
      return blendShots(
        base ?? frame(0, 0.26, -4.7, 0.592, 0, 13.47, 8.69),
        frame(36, 1.08, Z, 0.78, -0.31, 46, 34),
        u,
      );
    }
    const u = smooth((a - 4.26) / 2.52);
    return frame(62.65 + 0.37 * u, 1.43, Z, 0.244 + 0.125 * u, -0.442 + 0.244 * u, 12 - 5 * u, 7.23 - 2 * u);
  }
  const normal = frame(
    rail(d.x, [0, 17, 38, 61]),
    0.78,
    rail(d.z, [Z - 17, Z, Z + 17]) - 0.2,
    0.647,
    0,
    15.2,
    11.67,
  );
  if (g.phase === 'rescue') return frame(60.19, 0.93, Z - 0.11, 0.58, -0.038, 17.64, 10.45);
  if (g.phase === 'sail' || g.phase === 'sailhome') {
    const f = ferry(g);
    if (g.phase === 'sailhome' && a >= 4.4) {
      const u = smooth((a - 4.4) / 5.2);
      return frame(
        0.14,
        1.32 - u,
        f.z - 1.044 - 6.186 * u,
        0.224 + 0.368 * u,
        -0.526 * (1 - u),
        11.68 + 1.79 * u,
        6.45 + 2.24 * u,
      );
    }
    const home = g.phase === 'sailhome';
    const u = smooth((a - 0.34) / 2);
    const v = home ? 0 : smooth((a - 4.74) / 2.86);
    const w = home ? 15.7 : 14.81;
    const boat = frame(
      f.x + (home ? 0.85 : -1.64) * (1 - u),
      1.01 + 0.19 * u,
      Z,
      0.536 - 0.334 * u,
      (home ? -0.187 : -0.144) - 0.156 * u,
      w - 7.64 * u,
      9.3 - 4.35 * u,
    );
    return blendShots(boat, frame(60.19, 0.93, Z - 0.11, 0.58, -0.038, 17.64, 10.45), v);
  }
  if (g.phase === 'port' && p.selected >= 0 && p.departure < 1) {
    const t = g.time - p.stamp,
      n = nodes[sector(d)];
    if (t < 3.54 && n.job === p.selected) {
      const look = [
        frame(21.3, 2.658, -16.77, 0.293, -0.31, 9.44, 7.14),
        frame(38, 1.29, -17.35, 0.265, 0.133, 11.967, 6.486),
        frame(15.292, 2.3, 18.273, 0.365, -0.421, 11.672, 8.45),
        frame(41.81, 0.842, 17.684, 0.436, d.x < 42 ? 0.91 : -0.91, 7.44, 5.166),
      ][p.selected];
      const q = smooth((t - 0.05) / 0.93) * (1 - smooth((t - 2.39) / 1.15)) * (1 - smooth(p.departure));
      return blendShots(normal, look, q);
    }
  }
  // A slight dolly keeps the small silhouette readable on a phone.
  const tall = smooth((1.31 - aspect) / 0.65);
  const tower = sector(d) === 3;
  const weight = tower ? 0.227 : 0.41;
  normal.h = Math.max(10.47, (15.09 - 3.12 * tall) / aspect);
  normal.x = mix(normal.x, d.x, weight * (0.35 + 0.65 * tall));
  normal.z = mix(normal.z, d.z - 0.56, 0.257);
  normal.pitch = 0.603 + 0.061 * tall;
  normal.yaw = 0.034 * Math.sin(0.146 * normal.x);
  if (g.phase === 'port' && g.folk.letter) {
    const f = g.folk;
    const edge =
      smooth((d.x - 18.7) / 3.2) *
      (1 - smooth((d.x - 32.25) / 3)) *
      (1 - smooth((Math.abs(d.z - 1.6) - 1.22) / 2));
    const active = f.letter < 5 ? 1 : 1 - smooth((g.time - f.mark - 2.52) / 1.446);
    const k = edge * active * smooth((g.time - f.mark + (f.letter === 1 ? 0 : 1)) / 0.811);
    if (k > 0) {
      const catchLetter = f.letter === 5 ? smooth((g.time - f.mark) / 1.297) : 0;
      const tracking = frame(d.x, 0.526, 0.743, 0.485, -0.17, 8.29, 5.388);
      const handoff = frame(mix(d.x, 33.071, 0.61), 0.759, 1.316, 0.257, -0.192, 5.91, 4.077);
      return blendShots(normal, blendShots(tracking, handoff, catchLetter), k);
    }
  }
  if (d.x < 8) {
    return blendShots(streetLens(g, aspect, 0, 0, 0, 0), normal, smooth(d.x / 8));
  }
  return normal;
}
