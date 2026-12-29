import { ticket } from './ticket.js';
import { catPose } from './neighbours.js';
import { localSprite } from './canvas-neighbours.js';
import { boards, cellW, cellH, plateH, project, earFrames, patchSize, listeningPatch } from './storyboard.js';
import { direct, answer, porchShot, echoFront, listeningShot } from './direction.js';
import { STATION } from './town.js';
import { acting } from './story.js';
import { smooth } from './motion.js';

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
  const sourceH = plateH(name);
  // One uniform scale for the porch, dog and cat. On narrow screens the
  // extra rows reveal roof and water above and below the landscape frame.
  const tall = sourceH > cellH && width < height;
  const scale = tall
    ? Math.min(width / (name === 'room' ? 562 : 472), height / cellH)
    : Math.min(width / cellW, height / cellH);
  const slide = g.phase === 'threshold' ? smooth((g.dog.x - STATION - 0.47) / 1.08) : 0;
  const center = tall ? (name === 'room' ? 409 : 329 + slide * 68) : cellW / 2;
  const overscan = (sourceH - cellH) / 2;
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, name === 'room' ? '#452636' : '#192e48');
  bg.addColorStop(0.55, '#1b2435');
  bg.addColorStop(1, '#0e2032');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);
  ctx.translate(width * 0.5 - center * scale, (height - cellH * scale) * 0.5);
  ctx.scale(scale, scale);
  ctx.beginPath();
  ctx.rect(0, -overscan, cellW, sourceH);
  ctx.clip();
  ctx.drawImage(
    images[name],
    (index % 2) * cellW,
    Math.floor(index / 2) * sourceH,
    cellW,
    sourceH,
    0,
    -overscan,
    cellW,
    sourceH,
  );
  if (name === 'room' && g.folk.cat === 4)
    localSprite(ctx, images, 4, 5, 205, 225 + 4 * Math.sin(time * 2.503), 116);
  if (name === 'voyage' && g.folk.letter === 5 && index >= 4) {
    const u = 134 + 70 * (a - 3.06),
      v = 390 + 16 * Math.sin(time);
    localSprite(ctx, images, 5, index % 6, u, v, 31);
    ctx.fillStyle = '#ff3928';
    ctx.beginPath();
    ctx.moveTo(u, v - 5);
    ctx.lineTo(u + 14, v - 5);
    ctx.lineTo(u, v - 22);
    ctx.fill();
    ctx.fillStyle = '#ffebc1';
    ctx.fillRect(u, v - 11, 9, 2.7);
  }
  if (name === 'room' && g.port.flight.won) {
    ctx.save();
    ctx.translate(560, 183);
    ctx.rotate(-0.29);
    for (const s of [-1, 1])
      for (let i = 0; i < 6; i++) {
        const w = [4, 6, 7, 6, 5, 3][i];
        ctx.fillStyle = i > 3 ? '#424e6b' : '#fff1d2';
        ctx.beginPath();
        ctx.ellipse(s * w * 0.83, 18 - 9 * i, w * 0.74, 11.6, s * 0.44, 0, Math.PI * 2);
        ctx.fill();
      }
    ctx.fillStyle = '#ffc444';
    ctx.fillRect(-1, -33, 2, 70);
    ctx.restore();
  }
  if (name === 'room' && g.port.tram.story === 'safe') {
    ctx.save();
    ctx.translate(629, 238);
    ctx.rotate(-0.116);
    ctx.drawImage(ticket(), -42, -19.6, 84, 39.2);
    ctx.restore();
  }
  if (photo) {
    if (name === 'wake') {
      const shot = direct({ ...g, age: stamps[index] }, cellW / cellH, porchShot(cellW / cellH));
      const pos = project(shot, STATION + 0.192, 1.098, -0.25);
      const px = cellH / shot.h;
      mount(ctx, photo, cellW / 2 + pos.x * px, cellH / 2 + pos.y * px, 0.646 * px);
    }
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
    const shot = porchShot(cellW / cellH);
    const pixels = cellH / shot.h;
    const pos = project(shot, d.x, 0.142 * smooth((0.729 - d.z) / 0.61), d.z);
    const x = cellW / 2 + pixels * pos.x,
      y = cellH / 2 + pixels * pos.y;
    if (g.phase === 'reply' && g.folk.cat === 4 && time < 3.07) {
      const k = catPose(g),
        cat = project(shot, k.x, k.y, k.z);
      ctx.save();
      ctx.globalAlpha *= 1 - smooth((time - 2.66) / 0.41);
      localSprite(
        ctx,
        images,
        4,
        Math.floor(k.pace) % 5,
        cellW / 2 + cat.x * pixels,
        cellH / 2 + cat.y * pixels,
        pixels,
      );
      ctx.restore();
    }
    const dir = ((Math.round((d.yaw * 4) / Math.PI) % 8) + 8) % 8;
    const frame = g.time - g.lastBark < 0.31 ? 3 : d.speed < 0.12 ? 0 : Math.sin(d.gait * 1.396) > 0 ? 1 : 2;
    if (g.time - g.lastBark < 0.48)
      ring(ctx, x, y, 43 + 420 * (g.time - g.lastBark), 1 - (g.time - g.lastBark) / 0.48);
    const unit = pixels / 116;
    const pose = acting(g).hesitate > 0.34 ? 4 : frame;
    ctx.drawImage(
      images.porch,
      dir * 160,
      pose * 160,
      160,
      160,
      x - 80 * unit,
      y - 125 * unit,
      160 * unit,
      160 * unit,
    );
  }
  ctx.restore();
}

// Use one projected crop for all eight ear, head and shoulder poses. The
// distant knock is drawn live in the water, independently of the plate.
export function paintLookout(ctx, image, g, width, height, opacity) {
  const shot = listeningShot(width / height);
  const w = image.width,
    h = image.height - patchSize;
  const pixels = w / 24;
  const scale = Math.max(width / w, height / h, height / (shot.h * pixels));
  const time = g.phase === 'back' ? Infinity : g.age;
  let frame = 0;
  while (frame < earFrames.length - 1 && time > (earFrames[frame] + earFrames[frame + 1]) / 2) frame++;
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.translate(width / 2, height / 2);
  ctx.scale(scale, scale);
  ctx.drawImage(image, 0, 0, w, h, -w / 2, -h / 2, w, h);
  const { x, y } = listeningPatch;
  ctx.drawImage(
    image,
    frame * patchSize,
    h,
    patchSize,
    patchSize,
    x - w / 2,
    y - h / 2,
    patchSize,
    patchSize,
  );
  ctx.strokeStyle = '#fff2bb';
  ctx.lineWidth = 6.4;
  for (const age of answer(g)) {
    const wave = echoFront(age);
    ctx.globalAlpha = wave.opacity;
    ctx.beginPath();
    for (let i = -10; i <= 10; i++) {
      const a = (i * wave.angle) / 10;
      const pos = project(
        shot,
        wave.x + Math.cos(a) * wave.radius,
        0.138,
        wave.z + Math.sin(a) * wave.radius,
      );
      ctx.lineTo(pos.x * pixels, pos.y * pixels);
    }
    ctx.stroke();
  }
  ctx.restore();
}
