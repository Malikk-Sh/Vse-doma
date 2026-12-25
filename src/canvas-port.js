import { drawLocals } from './canvas-neighbours.js';
import { Z, cart, cargoPose, bells, ferry, vanes, mooring, nodes, onBoard, nest } from './port.js';
import { eastCamera } from './direction.js';
import { smooth, tau, duskAmount } from './motion.js';
import { mix } from './math.js';

const s = Math.sin(0.592),
  c = Math.cos(0.592);
const step = (a) => (Math.abs(Math.sin(a)) < 0.32 ? 0 : Math.sin(a) > 0 ? 1 : 2);

// Tall screens reveal more open water during the flyover. Only sample
// unobstructed sea at the far east, never the full rows containing land.
function openWater(ctx, image) {
  const tile = document.createElement('canvas');
  tile.width = 448;
  tile.height = 384;
  tile.getContext('2d').drawImage(image, 684, 886, tile.width, tile.height, 0, 0, tile.width, tile.height);
  return ctx.createPattern(tile, 'repeat');
}

// The two plates and prop sheet are orthographic renders of the WebGL port.
// Keep all interactive props separate so their positions match the simulation.
export function canvasPort(ctx, images, g, w, h, t) {
  const p = g.port,
    d = g.dog;
  const view = eastCamera(g, w / h);
  const scale = h / view.h;
  const y = (z, up = 0) => s * z - c * up;
  const px = view.x - (w * 0.5) / scale,
    py = y(view.z, view.y) - view.h / 2;
  ctx.save();
  ctx.scale(scale, scale);
  ctx.translate(-px, -py);
  const width = w / scale,
    height = h / scale;
  if (px < 4 || px + width > 76 || py < -20 || py + height > 20) {
    images.water ??= openWater(ctx, images.outer);
    ctx.save();
    ctx.scale(1 / 32, 1 / 32);
    ctx.fillStyle = images.water;
    ctx.fillRect(px * 32, py * 32, width * 32, height * 32);
    if (py < -20) {
      const mist = ctx.createLinearGradient(0, -640, 0, -1696);
      mist.addColorStop(0, 'rgba(134,162,183,.22)');
      mist.addColorStop(1, 'rgba(134,162,183,.63)');
      ctx.fillStyle = mist;
      ctx.fillRect(px * 32, py * 32, width * 32, -(py + 20) * 32);
    }
    ctx.restore();
  }
  ctx.drawImage(images.quay, -15, -18, 30, 36);
  ctx.drawImage(images.harbour, 4, -20, 36.025, 40);
  ctx.drawImage(images.outer, 40, -20, 36.025, 40);
  const ring = (x, z, r, k, color, fill = false) => {
    ctx.beginPath();
    ctx.ellipse(x, z, r, r * k, 0, 0, tau);
    if (fill) {
      ctx.fillStyle = color;
      ctx.fill();
    } else {
      ctx.strokeStyle = color;
      ctx.stroke();
    }
  };
  const draw = (i, x, v, rot = 0, factor = 1) => {
    const size = 384 / 56;
    ctx.save();
    ctx.translate(x, v);
    ctx.rotate(rot);
    ctx.scale(factor, factor);
    ctx.drawImage(
      images.props,
      (i % 3) * 384,
      Math.floor(i / 3) * 384,
      384,
      384,
      -size / 2,
      -size / 2,
      size,
      size,
    );
    ctx.restore();
  };
  const flash = (x, v, k) => {
    const grad = ctx.createRadialGradient(x, v, 0, x, v, k);
    grad.addColorStop(0, '#fffada');
    grad.addColorStop(0.31, '#ffb028b3');
    grad.addColorStop(1, '#ff820000');
    ctx.fillStyle = grad;
    ctx.fillRect(x - k, v - k, 2 * k, 2 * k);
  };
  const sprite = (u, v, W, H, x, bottom, anchor) => {
    const density = W === 256 ? 50 : 56;
    ctx.drawImage(
      images.actors,
      u,
      v,
      W,
      H,
      x - W / (2 * density),
      bottom - anchor / density,
      W / density,
      H / density,
    );
  };
  if (g.phase === 'walk') {
    for (let i = 0; i < 26; i++) {
      ctx.fillStyle = i % 2 ? '#b57b51' : '#c58652';
      ctx.fillRect(44.51 + 0.391 * i, y(Z - 1.771), 0.383, 3.54 * s);
    }
  } else {
    const f = ferry(g);
    if (onBoard(g)) {
      for (let i = 0; i < 4; i++)
        for (const a of [-1, 1]) {
          const v = (t * 1.12 + i * 0.25) % 1;
          ring(
            f.x + 1.14 - 4 * v,
            y(f.z + a * (1.72 + v * 0.451)),
            0.534 * Math.sin(Math.PI * v),
            0.119,
            '#fff4d587',
            true,
          );
        }
    }
    draw(1, f.x, y(f.z, 0.027 * Math.sin(t * 3)), 0.021 * Math.sin(t * 3.3));
  }
  for (const i of [0, 1]) sprite(1024, i * 288, 256, 288, g.houses[i].x, y(g.houses[i].z), 228);
  const stream = [{ x: 11.42, z: vanes[0].z }, ...vanes, { x: 22, z: vanes[3].z }];
  ctx.beginPath();
  ctx.moveTo(stream[0].x, y(stream[0].z));
  for (const pt of stream.slice(1, p.live + 2)) ctx.lineTo(pt.x, y(pt.z));
  ctx.strokeStyle = '#ffcb39';
  ctx.lineWidth = 0.25;
  ctx.stroke();
  vanes.forEach((v, i) => {
    ctx.save();
    ctx.translate(v.x, y(v.z, 0.148));
    ctx.scale(1, s);
    ring(0, 0, 1.022, 1, '#154b53', true);
    ctx.rotate(((p.rot[i] - smooth(p.turning[i] / 0.24)) * Math.PI) / 2);
    ctx.strokeStyle = '#fff5d5';
    ctx.lineWidth = 0.265;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0.718);
    ctx.lineTo(0, -0.725);
    ctx.moveTo(-0.572, -0.068);
    ctx.lineTo(0, -0.704);
    ctx.lineTo(0.572, -0.068);
    ctx.stroke();
    ctx.restore();
    if (p.live === i) flash(v.x, y(v.z, 0.175), 1.2 + 0.22 * Math.sin(5.4 * t));
  });
  const moving = p.finished[0] ? Math.max(0, g.time - p.millStart) : 0;
  draw(0, 22.06, y(nodes[2].z - 2.416, 3.67), 0.728 + t * 0.023 + moving * 2.7);
  for (const [i, b] of bells.entries()) {
    const win = g.time - p.stamp - i * 0.31;
    const lit = p.flash === i || (p.selected === 1 && win > 0 && win < 2.367);
    draw(
      3,
      b.x,
      y(nodes[3].z - 4.371, 2.88),
      lit ? -0.56 * Math.sin(11 * p.flashTime) : 0.021 * Math.cos(t * 2.3 + i),
    );
    if (lit) {
      flash(b.x, y(nodes[3].z - 3.877, 1.49), 2.52);
      flash(b.x, y(b.z + 0.633), 1.49);
    }
  }
  for (const [i, box] of p.crates.entries()) {
    const pose = cargoPose(g, i),
      { x, z } = pose;
    ring(x - 0.21, y(z), 0.951, 0.473, '#07213a45', true);
    if (pose.line) {
      ctx.beginPath();
      ctx.moveTo(16.07, y(15.81, 5.19));
      ctx.lineTo(x, y(z, pose.y + 1.35));
      ctx.strokeStyle = '#211d36';
      ctx.lineWidth = 0.066;
      ctx.stroke();
    }
    draw(2, x, y(z, pose.y), pose.roll);
    if (box.done && !p.finished[2]) flash(x, y(z, 1.426), 1.35);
  }
  draw(4, nest.x, y(nest.z, 0.427), 0.095 * Math.cos(t * 2.14));
  p.chicks.forEach((b, i) => {
    const bounce = Math.max(0, Math.sin(t * (b.walk ? 12 : 3.58) + i * 2.17));
    ring(b.x, y(b.z), 0.378, 0.56, '#40192469', true);
    draw(5, b.x, y(b.z, bounce * (b.walk ? 0.323 : 0.16)), 0.137 * Math.cos(t * 6 + i));
  });
  for (const [i, done] of p.finished.entries()) if (done) flash(40.519 + 0.874 * i, y(Z - 2.38, 3.219), 1.02);
  if (g.phase === 'port' && p.finished.every(Boolean)) flash(mooring.x, y(Z - 1.21, 1.3), 1.639);
  if (g.phase !== 'walk') {
    const b = cart(g);
    const frame = b.mode === 'idle' ? 0 : step(b.gait);
    if (Math.hypot(d.x - b.x, d.z - b.z) < 2.57 && d.z < b.z) ctx.globalAlpha = 0.6;
    sprite(frame * 256, 576, 256, 288, b.x, y(b.z, b.height), 228);
    ctx.globalAlpha = 1;
  }
  drawLocals(ctx, images, g, t, true);
  const age = g.time - g.lastBark;
  if (age < 0.53) {
    ctx.lineWidth = 0.061;
    ctx.globalAlpha = 1 - smooth((age - 0.243) / 0.28);
    ring(d.x, y(d.z), 0.52 + 2.78 * Math.min(1, age * 2.66), s, '#fff5b4');
    ctx.globalAlpha = 1;
  }
  const direction = ((Math.round((d.yaw * 8) / tau) % 8) + 8) % 8;
  const frame = age < 0.3 ? 3 : d.speed > 0.12 ? step(d.gait * 1.396) : 0;
  sprite(direction * 160, 864 + frame * 160, 160, 160, d.x, y(d.z, d.height || 0), 119);
  ctx.restore();
  ctx.fillStyle = 'rgba(232,94,59,' + duskAmount(g) * 0.112 + ')';
  ctx.fillRect(0, 0, w, h);
}
