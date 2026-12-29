import { flightPose } from './rookery.js';
import { MARKET, JOIN, eastern } from './shore.js';
import { cord } from './passage.js';
import { viewAcross, reveal, trumpets } from './lookout.js';
import { deck } from './terrain.js';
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
  const low = porchShot(aspect);
  if (p === 'threshold' && upright) {
    // When the dog walks to the jamb, keep a paw's width to the frame edge.
    low.x += upright * 0.59 * smooth((g.dog.x - STATION - 0.47) / 1.08);
  }
  if (p === 'bath') {
    const b = g.houses[2];
    if (b?.mode === 'wind' || b?.mode === 'step') {
      const prep = b.mode === 'wind' ? smooth(b.age / 0.39) : 1 - smooth(b.age / 0.42);
      base.y += 0.62 * prep;
      base.h += 0.31 * prep;
    }
    if (g.leapAt != null) {
      const t = g.time - g.leapAt;
      const frame = shot(
        0.23 * (b.x + g.dog.x),
        2.08,
        -0.31,
        0.327,
        0.54,
        7.38 + Math.min(3, Math.abs(b.x - g.dog.x) * 0.6),
        8.16,
      );
      // Settle the vertical framing first. The pan carries on past takeoff.
      const k = 1 - smooth((t - 0.87) / 1.18);
      const yaw = mix(base.yaw, frame.yaw, smooth(t / 0.6) * k);
      dolly(frame, smooth(t / 0.36) * k);
      base.yaw = yaw;
      return base;
    }
  }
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
    const listen = smooth((a - 1.23) / 1.18);
    return dolly(listeningShot(aspect), listen);
  }
  if (p === 'back') return dolly(listeningShot(aspect), 1 - smooth(a / 1.76));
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
  const busy =
    g.phase === 'herd' ? smooth(g.age / 0.46) : Number(g.phase === 'bath' || g.phase === 'arrival');
  const close = (1 - follow) * mix(0.68, 0.32, busy);
  const vertical = smooth((1.29 - aspect) / 0.63);
  const track = close * (0.45 + 0.55 * vertical);
  let x = mix(center, g.dog.x, track);
  if (g.phase === 'homeward' && g.folk.cat > 0) {
    const gap = Math.abs(g.dog.x - g.folk.kit.x);
    const focus = smooth((7.81 - gap) / 2.11) * smooth((gap - 1.07) / 2.43);
    x = mix(x, (g.dog.x + g.folk.kit.x) / 2, focus * (0.54 + 0.46 * vertical));
  }
  const frame = {
    x,
    h: Math.max(
      mix(7.77, 8.36, busy) + 0.35 * west + 0.68 * widening + 1.33 * follow,
      (13.47 - mix(5.89, 3.54, busy) * vertical + follow * 1.5) / aspect,
    ),
    y: 0.43 + 0.42 * west + 0.543 * vertical,
    z:
      mix(-0.48 + 0.92 * west, g.dog.z, mix(0.395, 0.153, busy) * (1 - follow)) -
      0.38 * widening -
      4.26 * follow,
    pitch: 0.579 + 0.042 * busy - 0.083 * west - 0.043 * vertical,
    yaw: west * 0.071 + 0.037 * (1 - west) * (1 - follow),
  };
  // Cross the datum with the same lens on both sides, even on a retreat.
  if (g.phase === 'walk' && !eastern(g) && g.dog.x > 0) {
    const harbour = eastCamera({ ...g, phase: 'port', dog: { ...g.dog, x: g.dog.x + MARKET } }, aspect);
    harbour.x -= MARKET;
    return blendShots(frame, harbour, smooth(g.dog.x / (JOIN - MARKET)));
  }
  const sand = smooth((g.dog.z - 3.66) / 2.69) * west;
  frame.z = mix(frame.z, g.dog.z - 0.51, sand);
  frame.x = mix(frame.x, g.dog.x, sand * 0.73);
  // The lens sinks with the knock, opening enough space for the first
  // boots and the dog. Leave the shot immediately if he runs away.
  const bakery = g.bakery;
  const room = 1.574 * Math.max(0, g.dog.z - 2.55);
  if (bakery && bakery.start !== null && ['call', 'return', 'herd'].includes(g.phase)) {
    const d = g.dog;
    const distance = Math.hypot(d.x + 1.55, d.z - 1.55);
    const attention = smooth((6.2 - distance) / 3.2);
    const settle = smooth((g.time - bakery.start) / 0.77);
    const released = bakery.shut === null ? 0 : smooth((g.time - bakery.shut - 0.54) / 0.77);
    const close = attention * settle * (1 - released);
    const first = {
      x: -0.417 + d.x * 0.162,
      y: 1.48,
      z: 0.87,
      h: Math.max(6.16 + room, (8.66 - 1.06 * vertical) / aspect),
      pitch: 0.347 + 0.046 * vertical,
      yaw: 0.147,
    };
    if (close > 0) return blendShots(frame, first, close);
  }
  const firstInLine = g.houses[0];
  if (firstInLine.mode === 'bump') {
    const beat = firstInLine.age;
    const enter = smooth(beat / 0.61) * (1 - smooth((beat - 1.25) / 0.79));
    const hold = 1 - smooth((Math.hypot(g.dog.x, g.dog.z - 1.98) - 1.53) / 2.11);
    return blendShots(
      frame,
      {
        x: 0,
        y: 1.47,
        z: -0.78,
        h: Math.max(7.57 + room, 7.5 / aspect),
        pitch: 0.432,
        yaw: 0.03,
      },
      enter * hold,
    );
  }
  return frame;
}
function blendShots(from, to, t) {
  for (const axis in from) from[axis] = mix(from[axis], to[axis], t);
  return from;
}
export function cameraMask(g) {
  const a = g.age;
  if (g.port?.survey) return 1 - smooth(Math.abs(g.port.survey.age - reveal) / 0.18);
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
export function eastCamera(g, aspect, base, perspective = true) {
  const shot = portLens(g, aspect, base),
    p = g.port,
    d = g.dog;
  if (
    (g.phase !== 'port' && !(g.phase === 'walk' && p.east)) ||
    viewAcross(g) ||
    d.z <= 2.78 ||
    d.x <= -4 ||
    d.x >= 31.5
  )
    return shot;
  const tall = smooth((1.31 - aspect) / 0.65);
  // The parallel Canvas atlas composes these views in canvasLens.
  const portrait = perspective ? tall : 0;
  const reach =
    smooth((d.z - 2.97) / 3.3) *
    smooth((d.x + 4) / 4) *
    smooth((31.5 - d.x) / 5) *
    smooth((d.z - 4.9) / 2.35 + smooth((d.x - 11) / 4));
  const lane = smooth((24.6 - d.x) / 5);
  const entry = smooth((d.x - 11) / 4) * (1 - smooth((d.z - 7.03) / 4.51));
  const gate =
    smooth((d.z - 10.74) / 3.58) *
    (1 - smooth((d.z - 15.35) / 3.66)) *
    smooth((d.x - 4) / 3.9) *
    smooth((13.26 - d.x) / 4.46);
  const bow =
    smooth((d.x - 11.23) / 3.18) *
    smooth((d.z - 9.14) / 4.52) *
    (1 - smooth((d.z - 17.02) / 4.21)) *
    smooth((21 - d.x) / 3);
  const survey = smooth((d.z - 18.7) / 4.04) * smooth((21.1 - d.x) / 5.45);
  const ramp = smooth((d.x - 15.2) / 4.9) * smooth((d.z - 15.32) / 5.09);
  const distance = deck(d.x, d.z);
  const aft = p.finished[2] ? 1 : 0;
  const bend = bow * smooth((d.z - 14.26) / 2.219);
  const passage =
    smooth((d.z - 6.82) / 2.33) *
    smooth((11.78 - d.z) / 2.31) *
    smooth((d.x - 5.3) / 3.3) *
    smooth((15.8 - d.x) / 3);

  const pivot = smooth((d.z - 16.64) / 2.69) * (1 - smooth((d.z - 20.4) / 1.87)) * smooth((19 - d.x) / 3);
  const lens = {
    x:
      d.x +
      portrait * (2.79 * gate + 0.81 * bow * aft) +
      (0.84 * (p.leadX || 0) + 3.126 * gate + (0.81 + 1.47 * aft) * bow - 0.6 * ramp - 0.68 * entry) *
        (1 - 0.57 * tall),
    z: d.z + 0.64 * (p.leadZ || 0) + 1.25 * entry + gate - 0.38 * ramp,
    y: distance + 1 + entry * 1.47 + bow * 0.12 + gate * 0.06,
    pitch:
      0.54 -
      0.234 * entry -
      (0.379 - 0.121 * aft) * bow -
      0.094 * gate +
      0.092 * tall +
      0.729 * pivot +
      0.201 * bend +
      0.24 * smooth((d.z - 19.33) / 0.92) * (1 - smooth((d.z - 20.82) / 0.62)) * lane,
    yaw:
      lane *
        (-2.88 - 0.68 * entry + 0.219 * gate - 0.904 * passage + 0.477 * bend) *
        (1 - smooth((d.z - 16.43) / 3.96)) +
      0.41 * ramp,
    h: Math.max(
      8.48 + 0.96 * entry - (2.91 - 1.82 * aft) * bow + 0.66 * ramp + 0.583 * gate,
      (7.72 + entry * 1.87 + gate * (4.29 + 4.83 * portrait) + bow * aft * (3.13 + 1.48 * portrait)) / aspect,
    ),
  };
  // Keep the yard in view until the player turns down the tar slip.
  // West of the warehouse the old fixed framing lost the dog in portrait.
  const westExit = smooth((5.19 - d.x) / 5.3);
  if (survey > 0)
    blendShots(
      lens,
      {
        x: mix(10.13, d.x, mix(0.21 + 0.27 * tall, 0.97, westExit)),
        z: mix(25.88, d.z, mix(0.31, 0.91, westExit)),
        y: 1.04,
        pitch: 0.684,
        yaw: 0,
        h: Math.max(10.76, (14.14 - 3.31 * tall) / aspect),
      },
      survey,
    );
  const weight = reach * (1 - smooth((d.x - 21) / 5.5) * (1 - smooth((d.z - 9) / 6)));
  const out = blendShots(shot, lens, weight);
  out.distance = mix(Math.max(9, out.h * 1.33 + 5.73), 8.43 + 3 * tall, bow * weight);
  out.distance = mix(out.distance, 9.44 + 5.28 * tall, gate * weight);
  const a = g.time - p.stamp;
  if (p.selected === 2 && a < 4.64) {
    const b =
      smooth(a / 1.26) * (1 - smooth((a - 3.12) / 1.52)) * smooth((8 - Math.hypot(d.x - 13, d.z - 26)) / 4);
    blendShots(
      out,
      {
        x: mix(d.x, 16.3, 0.46) + 2.89 * portrait,
        y: 1.04,
        z: mix(d.z, 18.02, 0.52),
        pitch: 0.454,
        yaw: -0.31,
        h: Math.max(11.9, (13.55 + 4.23 * portrait) / aspect),
        distance: 23 + 15 * tall,
      },
      b,
    );
  }
  return out;
}
function portLens(g, aspect, base) {
  const a = g.age,
    d = g.dog,
    p = g.port;
  const frame = (x, y, z, pitch, yaw, w, h) => ({ x, y, z, pitch, yaw, h: Math.max(h, w / aspect) });
  if (g.phase === 'signal') {
    // Both legs of the flight are parameterised arcs. Ease the clock only at
    // the lighthouse, the steam and the landing, never at the old 4.26 cut.
    const returning = a > 4.87;
    const end = returning
      ? eastCamera({ ...g, phase: 'port', age: 0 }, aspect)
      : { ...streetLens({ ...g, phase: 'herd', age: 2 }, aspect, 0, 0, 1, 0), x: MARKET };
    const u = smooth(returning ? (INSPECT - a) / (INSPECT - 4.87) : a / 4.87);
    const arc = Math.sin(Math.PI * u);
    const view = blendShots({ ...end }, frame(62.69, 1.56, Z, 0.304, -0.301, 7.86, 5.88), u);
    view.z += (returning ? 5.12 : -2.3) * arc;
    view.y += arc * 1.86;
    view.pitch += arc * (returning ? 0.226 : 0.146);
    view.yaw += arc * (returning ? 0.21 : -0.28);
    view.h += arc * Math.max(returning ? 27 : 21, 27 / aspect);
    return view;
  }
  const bank = viewAcross(g);
  if (bank) return acrossCamera(bank, aspect);
  const normal = frame(
    rail(d.x, [0, 17, 38, 61]),
    0.78,
    rail(d.z, [Z - 17, Z, Z + 17]) - 0.2,
    0.647,
    0,
    15.2,
    11.67,
  );
  const tall = smooth((1.31 - aspect) / 0.65);
  const cape = () =>
    frame(
      mix(60.19, d.x, 0.48 * tall),
      0.93 + 0.36 * tall,
      Z - 0.11,
      0.58,
      -0.038,
      17.64 - 5.73 * tall,
      10.45,
    );
  if (g.phase === 'rescue') {
    const v = cape();
    v.z = mix(v.z, d.z - 0.63, smooth((d.z - 4.1) / 3.18));
    return v;
  }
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
    return blendShots(boat, cape(), v);
  }
  // Decelerate into the wider view of the three bells. The sector
  // boundary is a gameplay query, not a cut or a change of focal length.
  const tower = 1 - smooth((Math.hypot(d.x - nodes[3].x, d.z - nodes[3].z) - 5.85) / 5.52);
  const weight = mix(0.41 + 0.16 * tall, 0.227, tower);
  normal.y += 0.48 * tall + deck(d.x, d.z);
  normal.h = Math.max(10.47, (15.09 - mix(5.71, 4.19, tower) * tall) / aspect);
  normal.x = mix(normal.x, d.x, weight * (0.35 + 0.65 * tall));
  normal.z = mix(normal.z, d.z - 0.56, 0.257);
  normal.pitch = 0.603 + 0.061 * tall;
  normal.yaw = 0.034 * Math.sin(0.146 * normal.x);
  if (d.z < -14.9 && (d.z < -21 || Math.abs(d.x - 27.5) < 3)) {
    const t = p.tram;
    const inside = smooth((-d.z - 26.55) / 5);
    const riding = smooth((-d.z - 20.5) / 4.3);
    const center = mix(27.5, t.x, riding);
    const rear = smooth((-d.z - 29) / 3.2);
    const height = deck(d.x, d.z);
    const tea = t.story === 'safe' || t.story === 'moving' ? 1 : t.story === 'tea' ? smooth(t.age / 0.76) : 0;
    const steps = t.story === 'safe' ? 1 : t.story === 'moving' ? smooth(t.age / 2.1) : 0;
    const home = inside * smooth((19 - d.x) / 3);
    const lift = home * (0.32 + 0.36 * tea + 0.62 * steps);
    const doorway = smooth((-d.z - 26.42) / 2) * smooth((33 + d.z) / 2.8);
    const pan = t.story === 'called' ? smooth(t.age / 1.53) * (1 - smooth((t.age - 1.48) / 1.11)) : 0;
    const upper = frame(
      mix(center, d.x, 0.21 + 0.27 * inside),
      height + 0.65 + 0.47 * inside + lift,
      d.z - 1.6 + 0.94 * riding - 1.11 * inside + pan * 1.92,
      0.628 - 0.146 * riding + 0.094 * inside + 0.196 * doorway,
      -0.072 * Math.sin(((t.x - 27.5) * Math.PI) / 15) - 0.072 * rear,
      8.86 - 1.18 * riding - 0.42 * inside,
      8.36 - 1.72 * riding + 0.24 * inside + home * (0.53 + 0.67 * tea + 1.09 * steps) + pan * 1.37,
    );
    return blendShots(normal, upper, smooth((-d.z - 14.9) / 5.7));
  }
  // Open the skyline from the fishing village, then settle back into a
  // level, north-facing puzzle view before reaching the first vane.
  const approach =
    smooth((2.41 - d.z) / 4.21) *
    smooth((d.z + 11.9) / 6.7) *
    smooth((6.3 - Math.min(Math.abs(17 - d.x), Math.abs(38 - d.x))) / 3.7);
  if (approach && d.x > 9) {
    const left = d.x < 27.5;
    const k = approach,
      down = p.descent;
    blendShots(
      normal,
      frame(
        (left ? 17 : 38) + (left ? 1.18 : -0.91) * (1 - 0.18 * tall),
        2.24 + deck(d.x, d.z) * 0.38 - 0.62 * down,
        d.z - 4.18 + 2.68 * down,
        0.234 + 0.184 * tall + 0.18 * down,
        mix(left ? 0.298 : -0.255, left ? -0.156 : 0.026, tall),
        15.08 - 5.67 * tall,
        12.42 - 0.59 * down,
      ),
      k,
    );
  }
  const outskirts = Math.min(
    ...nodes.slice(1).map((n) => Math.max(Math.abs(d.x - n.x) - 5.68, Math.abs(d.z - n.z) - 4.21)),
  );
  if (outskirts > 0.19) {
    const outside = Math.max(d.z - 23.9, 10.65 - d.x, d.x - 44.1, Math.min(d.x - 24, 36 - d.x, d.z - 5.3));
    const strength = smooth((outskirts - 0.19) / 2.41) * smooth((outside + 1.6) / 3.2);
    normal.x = mix(normal.x, d.x, strength);
    normal.z = mix(normal.z, d.z - 0.49, strength);
  }
  if (d.x > 29 && d.z > 10) {
    const u = smooth((d.x - 29) / 5) * smooth((d.z - 10) / 5);
    const y = deck(d.x, d.z);
    const bank = frame(
      d.x + 0.64 * (p.leadX || 0),
      y + 0.69,
      d.z - 0.48 + 0.41 * (p.leadZ || 0),
      0.59,
      -0.079,
      8.52,
      8.67,
    );
    const bird = flightPose(g);
    if (bird) {
      const f = p.flight;
      const dx = Math.abs(d.x - bird.x),
        dz = Math.abs(d.z - bird.z);
      const tracking =
        f.phase === 'soaring'
          ? smooth(f.age / 0.416)
          : f.phase === 'return'
            ? 1 - smooth((f.age - 1.42) / 0.89)
            : 1;
      const attention = 1 - smooth((Math.hypot(d.x - f.call.x, d.z - f.call.z) - 1.05) / 3.12);
      const wide = smooth((Math.hypot(dx, dz) - 0.95) / 4.21);
      const chase = frame(
        (bird.x + d.x) * 0.5,
        0.51 + (y + bird.y) * 0.5,
        (bird.z + d.z) * 0.5 - 0.14,
        0.314 + 0.28 * wide,
        -0.194 + 0.14 * wide,
        dx + 3.89 + dz * 0.23,
        Math.max(4.29 + wide * 3.48, 4.52 + dz * 0.634 + Math.abs(bird.y - y) * 0.687),
      );
      blendShots(bank, chase, tracking * attention);
    }
    blendShots(normal, bank, u);
  }
  if (g.phase === 'port' && p.selected >= 0 && p.departure < 1) {
    const t = g.time - p.stamp,
      n = nodes[sector(d)];
    if (t < 3.54 && n.job === p.selected) {
      const look = [
        frame(21.3, 2.658, -16.77, 0.293, -0.31, 9.44, 7.14),
        frame(38, 1.29, -17.35, 0.265, 0.133, 11.967, 6.486),
        frame(nodes[4].x + 0.91, 1.76, nodes[4].z + 2.43, 0.365, -0.23, 10.77, 6.54),
        frame(41.81, 1.17, 17.684, 0.436, 0.78 * (1 - 2 * smooth((d.x - 41.03) / 1.94)), 7.44, 5.166),
      ][p.selected];
      look.y += deck(n.x, n.z);
      const q = smooth((t - 0.05) / 0.93) * (1 - smooth((t - 2.39) / 1.15)) * (1 - smooth(p.departure));
      return blendShots(normal, look, q);
    }
  }
  if (d.x < 29 && d.z > -15.2 && d.z < 12) {
    // Following the dog's velocity leaves room for the turn. Approach the
    // older puzzle compositions continuously before any interactive target.
    const u =
      smooth((29 - d.x) / 8) *
      smooth((d.z + 15.2) / 2.4) *
      smooth((12 - d.z) / 6.7) *
      (1 - smooth((d.x - 11) / 4) * smooth((-d.z + 2.55) / 5.7));
    const rise = deck(d.x, d.z);
    const street = frame(
      d.x + (0.84 - 0.29 * tall) * (p.leadX || 0),
      0.93 + 0.3 * tall + rise,
      d.z - 0.72 + 0.59 * (p.leadZ || 0),
      0.506 + 0.054 * tall,
      0.037 - 0.116 * (p.leadX || 0) + 0.084 * Math.sin(d.x * 0.27),
      10.96 - 3.1 * tall,
      8.84,
    );
    const fork = smooth((d.x - MARKET + 1) / 4) * smooth((-6 - d.x) / 5);
    street.x += fork * (1.29 - 0.36 * tall);
    street.z -= fork * 1.14;
    street.pitch -= 0.126 * fork;
    street.yaw -= 0.104 * fork;
    // Look past the foreground post. Return to the ordinary street lens
    // on either side of the span, including when backing up.
    const under = smooth((3.86 - Math.abs(d.x - MARKET - cord.x)) / 3.42) * smooth((d.z - 0.42) / 1.53);
    if (under > 0)
      blendShots(
        street,
        frame(
          d.x + 0.47 * (p.leadX || 0),
          0.842 + 0.3 * tall,
          d.z - 0.68,
          0.346 + 0.057 * tall,
          -0.595,
          7.88 - 2.66 * tall,
          6.46,
        ),
        under,
      );
    const overlook = smooth((-d.z - 4.9) / 4.3) * smooth((8.01 - Math.abs(d.x + 1)) / 4.1);
    street.pitch -= overlook * 0.269;
    street.yaw -= overlook * 0.836;
    street.x += overlook * 1.52;
    street.y += overlook * 0.314;
    street.z -= overlook * 0.47;
    // The rear lanes lie directly behind tall eaves. Rise on approach
    // and settle again before the signal pier, on the same path both ways.
    const backstreet =
      smooth((-d.z - 1.33) / 2.43) *
      smooth((d.x - 6.02) / 4.59) *
      smooth((26 - d.x) / 3.87) *
      (1 - smooth((-d.z - 5.06) / 2.54));
    // Clear the tip of the crane boom as the southern bridge comes into view.
    const slipway =
      smooth((d.z - 2.92) / 3.13) * smooth((11.31 - d.z) / 2.46) * smooth((5.39 - Math.abs(d.x - 17)) / 2.68);
    street.pitch += 0.124 * slipway * (1 - tall);
    const bend = smooth((-d.z - 0.63) / 3.37) * smooth((5.2 - Math.abs(d.x - 8.73)) / 3.87);
    street.pitch += 0.22 * backstreet + 0.255 * bend * (1 - backstreet);
    street.z += 0.61 * backstreet;
    const roof =
      smooth((d.z + 10.56) / 3.17) *
      smooth((-d.z - 3.68) / 1.98) *
      smooth((5.3 - Math.abs(d.x + 0.34)) / 2.39);
    street.pitch += 0.41 * roof;
    street.pitch += 0.17 * fork * smooth((-d.z - 0.34) / 1.53);
    const gateView = smooth((2.86 - Math.abs(d.x + 11.97)) / 2.44) * smooth((0.31 - d.z) / 1.63);
    street.pitch += 0.166 * gateView;
    street.yaw -= 0.403 * gateView;
    street.pitch += 0.115 * smooth((2.61 - Math.abs(d.x - 4.33)) / 2.4) * smooth((-d.z - 4.1) / 2.5);
    street.pitch +=
      0.21 *
      smooth((2.32 - Math.abs(d.x + 10.42)) / 1.31) *
      smooth((d.z - 0.53) / 1.48) *
      smooth((d.x + 11.94) / 1.14);
    street.yaw += under * (0.66 + 0.06 * tall) * smooth((d.x + 11.96) / 1.16);
    const f = g.folk;
    const first = f.slip
      ? smooth((g.time - f.lostAt) / 0.39) * (1 - smooth((g.time - f.lostAt - 1.04) / 0.92))
      : 0;
    const inspect = smooth((3.45 - Math.hypot(d.x - 7.24, d.z - 0.38)) / 2.58);
    if (first)
      blendShots(
        street,
        frame(mix(d.x, 8.29, 0.49), 1.04, 0.71, 0.36 + 0.098 * tall, -0.18, 7.12, 5.23),
        first,
      );
    if (inspect > 0 && f.letter !== 5)
      blendShots(
        street,
        frame(mix(d.x, 7.29, 0.43), 0.847, 0.51, 0.253 + 0.106 * tall, -0.19, 5.6 - 0.99 * tall, 4.23),
        inspect,
      );
    const launch =
      f.letter === 5 ? smooth((g.time - f.mark) / 0.36) * (1 - smooth((g.time - f.mark - 2.23) / 1.17)) : 0;
    const near = smooth((4.95 - Math.hypot(d.x - 22, d.z - 0.92)) / 2.82);
    if (near)
      blendShots(
        street,
        frame(
          mix(d.x, 22.07, 0.38) + 1.4 * launch,
          0.812,
          0.97,
          0.322 + 0.126 * tall,
          -0.362,
          6.11 + 1.6 * launch,
          4.73 + launch * 1.13,
        ),
        near,
      );
    // The new plateau rises behind the lower street. Look over the lip
    // and the back of the workshop even during the close-up on the sail.
    const hillside =
      smooth((d.x + 0.9) / 3.8) *
      smooth((14.2 - d.x) / 4.1) *
      smooth((d.z + 2.92) / 3.26) *
      smooth((6.41 - d.z) / 1.84);
    const clearPitch = 0.555 + 0.093 * tall + 0.39 * smooth((d.z + 0.14) / 3.79);
    street.pitch = mix(street.pitch, Math.max(street.pitch, clearPitch), hillside);
    const alley = backstreet * smooth((Math.abs(d.x - 17) - 0.58) / 1.94);
    return blendShots(normal, street, u + alley * (1 - u));
  }
  return normal;
}

// Positive yaw projects the return bridge towards the left. The arcs move
// across water off its west edge, never across the three sets of boots.
export function listeningShot(aspect) {
  return { x: -0.79, y: 1.03, z: -8.35, pitch: 0.359, yaw: 0.399, h: Math.max(5.52, 7.49 / aspect) };
}
export function echoFront(age) {
  return {
    x: -6.69,
    z: -6.91,
    radius: 2.84 + age * 3.42,
    opacity: smooth(age / 0.064) * (1 - smooth((age - 0.41) / 0.35)),
    angle: 0.262,
  };
}

// Also used when projecting a moving sprite on the overscanned Canvas plate.
export function porchShot(aspect) {
  const upright = smooth((1.21 - aspect) / 0.52);
  return {
    x: STATION - 0.34 - upright * 0.084,
    y: 1.107 - upright * 0.15,
    z: 0.688 + upright * 0.138,
    pitch: 0.292 - upright * 0.017,
    yaw: 0.147 - upright * 0.124,
    h: Math.max(4.22, (4.94 - upright * 0.58) / aspect),
  };
}

// Both views look down the long axis of a trumpet from the ridge. Keep
// the eye fixed on rotation of the phone so the roofs stay below the hook.
export function acrossCamera(job, aspect) {
  const yard = job === 2;
  const x = yard ? nodes[4].x - 0.7 : 39.05,
    z = yard ? nodes[4].z - 1.95 : 17.6;
  const eye = trumpets[yard ? 0 : 1];
  const dx = eye.x - x,
    dz = eye.z - 0.05 - z;
  const y = 1.12,
    dy = 7.21;
  return {
    x,
    y,
    z,
    yaw: Math.atan2(dx, dz),
    pitch: Math.atan2(dy, Math.hypot(dx, dz)),
    distance: Math.hypot(dx, dy, dz),
    h: Math.max(12.16, 12.92 / aspect),
  };
}
