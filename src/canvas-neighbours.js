import { clothesline } from './shore.js';
import { seabird } from './flock.js';
import {
  sellerSpot,
  sellerWave,
  fishStall,
  gullFlight,
  fishLeap,
  buoyLift,
  featherDrift,
} from './reactions.js';
import {
  floats,
  buoy,
  catPose,
  steps,
  tidePhase,
  sailPose,
  toyPose,
  mayaPose,
  captain,
} from './neighbours.js';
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
    for (let i = 0; i < 4; i++) {
      const b = seabird(t, i);
      ctx.save();
      ctx.translate(b.x, y(b.z, b.y));
      ctx.strokeStyle = '#fff4d7';
      ctx.lineWidth = 0.065;
      const flap = b.flap ? 0.16 * Math.sin(13 * t + i) : -0.086;
      ctx.beginPath();
      ctx.moveTo(-0.34, flap);
      ctx.quadraticCurveTo(-0.14, -0.12, 0, 0);
      ctx.quadraticCurveTo(0.12, -0.12, 0.34, flap);
      ctx.stroke();
      ctx.restore();
    }
    for (let i = 0; i < 4; i++) {
      const cloth = clothesline(d, t, i);
      const h = 1.38 * (c * Math.cos(cloth.lift) - s * Math.sin(cloth.lift));
      ctx.save();
      ctx.translate(cloth.x, y(cloth.z, cloth.y));
      ctx.rotate(-cloth.slope);
      ctx.transform(1, 0, cloth.sway, 1, 0, 0);
      for (let j = 0; j < 6; j++) {
        ctx.fillStyle = i === 2 ? (j % 2 ? '#f7b347' : '#ef9b3a') : j % 2 ? '#ffeed7' : '#ead7c5';
        ctx.fillRect(-0.59 + 0.197 * j, 0, 0.206, h + 0.025 * Math.cos(j * 2.4));
      }
      ctx.fillStyle = '#965231';
      for (const side of [-1, 1]) ctx.fillRect(side * 0.5, -0.05, 0.05, 0.13);
      ctx.restore();
    }
    const girl = mayaPose(g);
    if (girl.reach > 0.03) {
      ctx.save();
      ctx.translate(girl.x, y(girl.z));
      ctx.rotate(-girl.reach * 0.297);
      ctx.scale(1, 1 - 0.15 * girl.reach);
      ctx.translate(-girl.x, -y(girl.z));
      cast(0, girl, false, true);
      ctx.restore();
    } else
      cast(
        0,
        girl,
        girl.point > 0.4 || (f.letter === 5 && g.time - f.mark > 1.46),
        girl.yaw < 0 || girl.glance > 0.72,
      );
    const lights = g.port.finished.filter(Boolean).length;
    const boots = lights < 2 ? steps.ground : steps.shelf;
    for (const side of [-1, 1]) {
      const bx = boots.x + side * 0.14,
        by = y(boots.z, boots.y);
      if (lights >= 2) shape(bx, y(steps.ground.z + 0.08), 0.115, 0.101, '#765844');
      shape(bx, by + 0.043, 0.115, 0.096, '#42333b');
      ctx.fillStyle = '#ee9017';
      ctx.fillRect(bx - 0.101, by - 0.327, 0.202, 0.337);
      shape(bx, by + 0.006, 0.109, 0.084, '#ffb017');
      shape(bx, by - 0.328, 0.108, 0.058, '#ffb017');
      shape(bx, by - 0.328, 0.077, 0.042, '#4d3021');
    }
    const afloat = lights === 4,
      basinY = y(afloat ? 7.46 : 4.84, afloat ? -0.147 + 0.043 * Math.sin(t * 3.21) : 0.02);
    const basinX = 11.03 + (afloat ? 0.46 * Math.sin(t) : 0);
    shape(basinX, basinY, 0.37, 0.189, '#265968');
    shape(basinX, basinY - 0.09, 0.346, 0.131, '#8ebfca');
    if (afloat) {
      ctx.beginPath();
      ctx.moveTo(10.83, y(5.55, 0.08));
      ctx.lineTo(basinX, basinY);
      ctx.strokeStyle = '#de984c';
      ctx.lineWidth = 0.043;
      ctx.stroke();
    }
    const { cover, visitor } = fishStall(g);
    if (visitor) {
      const n = 384 / 56;
      ctx.drawImage(
        images.props,
        768,
        384,
        384,
        384,
        visitor.x - n / 2,
        y(visitor.z, visitor.y) - n / 2,
        n,
        n,
      );
    }
    if (cover > 0.56) {
      ctx.fillStyle = '#387581';
      ctx.fillRect(12.48, y(-0.28, 0.68), 1.96, 0.345);
    }
    cast(1, captain, f.letter === 5);
    const hello = sellerWave(g) > 0.44;
    cast(2, sellerSpot, hello, hello && d.x < sellerSpot.x);
    if (!f.letter && g.phase === 'port') signal(girl.x, girl.z, 1.56);
    for (const i of floats.keys()) {
      const { x, z } = buoy(i);
      const b = y(z, -0.374 + 0.513 * g.water + buoyLift(g, i) + 0.064 * Math.sin(tidePhase(g) * tau - 1.66));
      shape(x, b, 0.214, 0.127, '#dc502b');
      shape(x, b - 0.133, 0.143, 0.092, '#fff3d4');
    }
    const p = toyPose(g, girl),
      v = sailPose(g, undefined, p);
    if (g.phase === 'sail' && f.letter === 5) {
      p.x = 44.43 - 0.45 * g.age;
      p.y = g.water * 0.513 - 0.468;
      p.z = 0.38;
      p.launch = 0;
      v.x = p.x;
      v.z = 0.38;
      v.y = p.y + 0.15;
    }
    if (p.launch > 0.1) {
      ctx.strokeStyle = '#ffe1a3';
      ctx.lineWidth = 0.028;
      ctx.beginPath();
      ctx.moveTo(girl.grip.x, y(girl.grip.z, girl.grip.y));
      ctx.lineTo(p.x, y(p.z, p.y));
      ctx.stroke();
    }
    localSprite(ctx, images, 5, frame, p.x, y(p.z, p.y));
    ctx.save();
    ctx.translate(v.x, y(v.z, v.y));
    ctx.scale(1, c * Math.cos(v.tilt) - s * Math.sin(v.tilt));
    ctx.rotate(-v.angle);
    ctx.scale(v.k, v.k);
    ctx.fillStyle = '#f13821';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0.65, 0);
    ctx.lineTo(0, -0.746);
    ctx.fill();
    ctx.fillStyle = '#fff7e2';
    ctx.fillRect(0, -0.237, 0.49, 0.109);
    ctx.restore();
    if (f.letter === 5) {
      ctx.fillStyle = '#ff4731';
      ctx.fillRect(captain.x + 0.39, y(captain.z, 2.1), 0.59, 0.337);
      ctx.fillStyle = '#fff6d2';
      ctx.fillRect(captain.x + 0.39, y(captain.z, 1.94), 0.59, 0.088);
    }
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
  }
  if (
    (port && !f.cat && (g.phase === 'walk' || g.phase === 'port')) ||
    (!port && ['call', 'herd', 'return', 'walk', 'bath', 'homeward'].includes(g.phase))
  ) {
    const cat = catPose(g, t);
    const rest = f.cat === 4 || (!f.cat && g.phase !== 'homeward');
    shape(cat.x, y(cat.z), 0.29, 0.108, '#2518245e');
    localSprite(ctx, images, 4, rest ? 5 : cat.speed > 0.3 ? frame % 5 : 0, cat.x, y(cat.z, cat.y));
    if (!f.cat && g.phase === 'homeward') signal(cat.x, cat.z, 0.791);
  }
  ctx.restore();
}
