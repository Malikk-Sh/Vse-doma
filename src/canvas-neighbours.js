import { sellerSpot, sellerWave, gullFlight, fishLeap, buoyLift, featherDrift } from './reactions.js';
import { floats, buoy, catPose, ready, tidePhase, letterPose, maya, captain, ledge } from './neighbours.js';
import { flood } from './weather.js';

const s = Math.sin(0.592),
  c = Math.cos(0.592);
const y = (z, up = 0) => s * z - c * up;
const tau = Math.PI * 2;
export function localSprite(ctx, images, row, frame, x, z, density = 1, flip = false) {
  const u = density / 70;
  ctx.save();
  ctx.translate(x, z);
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(images.locals, frame * 192, row * 192, 192, 192, -96 * u, -155 * u, 192 * u, 192 * u);
  ctx.restore();
}

export function drawLocals(ctx, images, g, t, port) {
  const f = g.folk,
    d = g.dog;
  const idle = Math.floor(t * 3) % 3;
  const frame = Math.floor(t * 7) % 6;
  function shape(x, y, w, h, tint, fill = true) {
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, 0, 0, tau);
    if (fill) {
      ctx.fillStyle = tint;
      ctx.fill();
    } else {
      ctx.strokeStyle = tint;
      ctx.stroke();
    }
  }
  function signal(x, z, h) {
    const b = y(z, h + 0.113 * Math.sin(t * 5));
    shape(x, b, 0.183, 0.182, '#ffb03f88');
    shape(x, b, 0.104, 0.104, '#fffaca');
  }
  function cast(i, q, wave = false, flip = false) {
    shape(q.x - 0.116, y(q.z), 0.423, 0.181, '#201e304a');
    localSprite(ctx, images, i, i === 3 ? frame : idle + (wave ? 3 : 0), q.x, y(q.z), 1, flip);
  }
  ctx.save();
  const plume = featherDrift(g);
  if (plume) {
    ctx.save();
    ctx.translate(plume.x, y(plume.z, plume.y));
    ctx.rotate(-plume.tilt);
    ctx.scale(plume.size, plume.size);
    shape(0.08, 0, 0.216, 0.085, '#fff1d4');
    shape(0.231, -0.018, 0.084, 0.061, '#7087aa');
    ctx.fillStyle = '#ecbb81';
    ctx.fillRect(-0.258, 0.01, 0.468, 0.028);
    ctx.restore();
  }
  const p = fishLeap(g);
  if (p) {
    ctx.save();
    const r = 0.15 + 0.77 * p.ripple;
    const water = y(p.z, p.surface);
    ctx.lineWidth = 0.043 * (1 - p.ripple);
    if (p.ripple < 1) shape(p.splashX, water, r, r * s, '#c3faef', false);
    for (const drop of p.drops)
      if (drop.r > 0) {
        shape(p.splashX + drop.x, water - drop.y * c, drop.r, drop.r * 1.4, '#fff1d4');
      }
    if (p.air) {
      ctx.translate(p.x, y(p.z, p.y));
      ctx.rotate(-p.tilt);
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(-0.337, 0.076 * side);
        ctx.rotate(-0.654 * side);
        shape(0, 0, 0.143, 0.066, '#f38038');
        ctx.restore();
      }
      shape(0, -0.018, 0.315, 0.145, '#ffefa0');
      shape(0.033, 0.051, 0.269, 0.114, '#ec7952');
      shape(0.188, 0, 0.036, 0.041, '#20243d');
    }
    ctx.restore();
  }
  if (port) {
    cast(0, maya, !!f.letter);
    cast(1, captain, f.letter === 5);
    const hello = sellerWave(g) > 0.44;
    cast(2, sellerSpot, hello, hello && d.x < sellerSpot.x);
    if (!f.letter && g.phase === 'port') signal(maya.x, maya.z, 1.56);
    for (const i of floats.keys()) {
      const { x, z } = buoy(i);
      const active = f.letter === i + 1,
        on = active && ready(g);
      const b = y(
        z,
        -0.374 +
          0.513 * g.water +
          buoyLift(g, i) +
          (active ? 0.181 : 0.064) * Math.sin(tidePhase(g) * tau - 1.66),
      );
      shape(x, b, 0.214, 0.127, '#dc502b');
      shape(x, b - 0.133, 0.143, 0.092, '#fff3d4');
      if (active) {
        shape(x, b - 0.249, on ? 0.487 : 0.26, on ? 0.469 : 0.27, on ? '#ffc45499' : '#ffd97333');
        shape(x, b - 0.249, 0.123, 0.114, on ? '#fffbd6' : '#bf933b');
      }
    }
    const p = letterPose(g);
    localSprite(ctx, images, 5, frame, p.x, y(p.z, p.y));
  } else {
    const a = gullFlight(g);
    const size = 384 / 56;
    ctx.save();
    ctx.translate(a.x, y(a.z, a.y));
    if (a.yaw < 0) ctx.scale(-1, 1);
    if (a.flap) ctx.rotate(0.26 * Math.sin(19.18 * g.time));
    ctx.drawImage(images.props, 768, 384, 384, 384, -size / 2, -size / 2, size, size);
    ctx.restore();
    const wet = flood(g);
    if (wet) {
      ctx.lineWidth = 0.019;
      ctx.globalAlpha = wet;
      ctx.fillStyle = '#33689140';
      ctx.fillRect(-52, -8, 76, 15);
      for (let i = 0; i < 90; i++) {
        const q = (t * (1.71 + i * 0.012) + i * 0.353) % 1;
        const x = -33 + ((i * 7.31) % 41);
        const z = -3 + ((i * 8.112) % 6.13);
        const r = 0.18 * Math.sin(q * Math.PI);
        shape(x, z, r, r * s, '#d9fbf978', false);
      }
      if (d.speed > 0.21) {
        const q = (g.time * 2.9) % 1;
        shape(d.x, d.z * s, 0.52 * q, 0.31 * q, '#d9fbf9c0', false);
      }
      ctx.globalAlpha = 1;
    }
    const morning = ['call', 'herd', 'return', 'walk'].includes(g.phase);
    if (morning)
      cast(3, { x: -12.702 + 2.269 * Math.sin(0.541 * t), z: 0.417 }, false, Math.cos(0.541 * t) < 0);
    if (morning || g.phase === 'bath' || g.phase === 'homeward') {
      const cat = f.cat ? catPose(g) : ledge;
      const rest = f.cat === 4 || (!f.cat && g.phase !== 'homeward');
      shape(cat.x, y(cat.z), 0.29, 0.108, '#2518245e');
      localSprite(ctx, images, 4, rest ? 5 : cat.speed > 0.3 ? frame % 5 : 0, cat.x, y(cat.z, cat.y));
      if (!f.cat && g.phase === 'homeward') signal(cat.x, cat.z, 0.791);
    }
  }
  ctx.restore();
}
