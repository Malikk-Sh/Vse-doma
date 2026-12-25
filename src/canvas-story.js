import { catPose } from './neighbours.js';
import { localSprite } from './canvas-neighbours.js';
import { boards, cellW, cellH } from './storyboard.js';
import { answer } from './direction.js';
import { smooth } from './motion.js';
import { STATION } from './town.js';

const sheetFor = {
  wake: 'wake',
  reply: 'doorstep',
  threshold: 'doorstep',
  board: 'boarding',
  voyage: 'voyage',
  win: 'room',
};

function ring(ctx, x, y, r, opacity) {
  ctx.save();
  ctx.globalAlpha *= opacity;
  ctx.strokeStyle = '#ffecc2';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(x, y, r, 0.264 * r, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}
function mount(ctx, canvas, x, y, w) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.106);
  ctx.fillStyle = '#ffedda';
  ctx.fillRect(-w * 0.56, -w * 0.58, w * 1.12, w * 1.28);
  ctx.drawImage(canvas, -w / 2, -w / 2, w, w);
  ctx.restore();
}

export function paintScene(ctx, images, g, photo, width, height) {
  const name = sheetFor[g.phase];
  if (!name) return;
  const time = g.age;
  const stamps = boards[name];
  const a = g.phase === 'threshold' ? 3.19 : time;
  let index = 0;
  while (index < stamps.length - 1 && a > (stamps[index] + stamps[index + 1]) * 0.5) index++;
  const alpha =
    name === 'wake'
      ? 1 - smooth((a - 4.39) / 1.46)
      : name === 'doorstep' && g.phase === 'reply'
        ? smooth(a / 0.53)
        : 1;
  if (!alpha) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  const scale = Math.min(width / cellW, height / cellH);
  // Keep the entire door and both paws in the safe frame on tall displays.
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, name === 'room' ? '#452636' : '#192e48');
  bg.addColorStop(0.55, '#1b2435');
  bg.addColorStop(1, '#0e2032');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);
  ctx.translate((width - cellW * scale) * 0.5, (height - cellH * scale) * 0.5);
  ctx.scale(scale, scale);
  ctx.beginPath();
  ctx.rect(0, 0, cellW, cellH);
  ctx.clip();
  ctx.drawImage(
    images[name],
    (index % 2) * cellW,
    Math.floor(index / 2) * cellH,
    cellW,
    cellH,
    0,
    0,
    cellW,
    cellH,
  );
  if (name === 'room' && g.folk.cat === 4)
    localSprite(ctx, images, 4, 5, 205, 225 + 4 * Math.sin(time * 2.503), 116);
  if (name === 'voyage' && g.folk.letter === 5 && index >= 4) {
    for (let i = 0; i < 6; i++) {
      const anchor = 22 + i * 34 + 70 * (a - 3.06);
      localSprite(ctx, images, 5, (i + index) % 6, anchor, 390 + 16 * Math.sin(i * 1.53 + time), 31);
    }
  }
  if (g.photo && photo) {
    if (name === 'room') mount(ctx, photo, 630, 159, 89);
    if (name === 'doorstep' && index === 0) mount(ctx, photo, 437, 221, 81);
    if (name === 'boarding' && index > 3)
      mount(ctx, photo, index === 4 ? 375 : 372, index === 4 ? 285 : 296, index === 4 ? 64 : 53);
  }
  for (const age of answer(g)) {
    const x = name === 'doorstep' ? 393 : name === 'wake' ? 211 : 423;
    ring(
      ctx,
      x,
      name === 'doorstep' ? 345 : name === 'wake' ? 397 : 356,
      34 + age * 329,
      1 - smooth(age / 0.73),
    );
  }
  if (name === 'doorstep') {
    const d = g.dog;
    // Orthographic projection of the live dog in the doorway plate.
    const dx = d.x - STATION + 0.34,
      dz = d.z - 0.688;
    const x = 352 + 127 * (dx * 0.989 - dz * 0.1465);
    const y =
      248 + 127 * (1.107 * 0.958 + (dx * 0.1465 + dz * 0.989) * 0.288) - 16 * smooth((0.729 - d.z) / 0.61);
    if (g.phase === 'reply' && g.folk.cat === 4 && time < 3.07) {
      const k = catPose(g),
        kx = k.x - STATION + 0.34,
        kz = k.z - 0.688;
      const cy = 248 + 127 * ((1.107 - k.y) * 0.958 + (kx * 0.1465 + kz * 0.989) * 0.288);
      ctx.save();
      ctx.globalAlpha *= 1 - smooth((time - 2.66) / 0.41);
      localSprite(ctx, images, 4, Math.floor(k.pace) % 5, 352 + 127 * (kx * 0.989 - kz * 0.1465), cy, 127);
      ctx.restore();
    }
    const dir = ((Math.round((d.yaw * 4) / Math.PI) % 8) + 8) % 8;
    const frame = g.time - g.lastBark < 0.31 ? 3 : d.speed < 0.12 ? 0 : Math.sin(d.gait * 1.396) > 0 ? 1 : 2;
    if (g.time - g.lastBark < 0.48)
      ring(ctx, x, y, 43 + 420 * (g.time - g.lastBark), 1 - (g.time - g.lastBark) / 0.48);
    ctx.drawImage(images.actors, dir * 160, 864 + frame * 160, 160, 160, x - 158, y - 234, 316, 316);
  }
  ctx.restore();
}
