import { boom, beacon } from './living-shore.js';
import { chickPose } from './rookery.js';
import { deck } from './terrain.js';
import { replyLight } from './lookout.js';

// Two square overscans plus only the rectangle around the moving watch house.
// Four states share their sea, sky and foreground. Coordinates in texels.
export const cell = 1152,
  ppm = 32,
  patchW = 624,
  patchH = 336;
export const poses = ['ready', 'corner', 'lit'];
// In the first shipyard pose only the signalwoman moves. The three
// exposures fit into the remaining margin beside the cabin patches.
export const glove = { x: 572, y: 476, w: 144, h: 173 };

// Use exactly the live camera's basis and perspective divide. A crop can
// change at any point in a reply, including a rotation of the phone.
export function projection(lens, x, y, z) {
  const dx = x - lens.x,
    dy = y - lens.y,
    dz = z - lens.z;
  const cos = Math.cos(lens.yaw),
    sin = Math.sin(lens.yaw);
  const a = Math.sin(lens.pitch),
    b = Math.cos(lens.pitch);
  const ahead = dx * sin + dz * cos;
  const factor = lens.distance / (lens.distance - dy * a - ahead * b);
  return { x: (dx * cos - dz * sin) * factor, y: (ahead * a - dy * b) * factor, factor };
}
export function panorama(ctx, images, g, w, h, t, job, lens) {
  const yard = job === 2,
    p = g.port;
  const span = cell / ppm;
  const scale = Math.max(w / span, h / span, h / lens.h);
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.scale(scale, scale);
  ctx.drawImage(images.ridge, yard ? 0 : cell, 0, cell, cell, -span / 2, -span / 2, span, span);
  if (yard) {
    const patch = poses.indexOf(p.yard.stage);
    if (p.yard.stage === 'cargo' && p.survey.age > 0.52) {
      const index = p.survey.age < 0.84 ? 0 : Math.sin(t * 8.15) > 0 ? 1 : 2;
      const { x, y, w, h } = glove;
      ctx.drawImage(
        images.ridge,
        poses.length * patchW + w * index,
        cell,
        w,
        h,
        (x - cell / 2) / ppm,
        (y - cell / 2) / ppm,
        w / ppm,
        h / ppm,
      );
    }
    if (patch >= 0)
      ctx.drawImage(
        images.ridge,
        patch * patchW,
        cell,
        patchW,
        patchH,
        -patchW / (2 * ppm),
        -patchH / (2 * ppm),
        patchW / ppm,
        patchH / ppm,
      );
  } else {
    for (const [i, b] of p.chicks.entries()) {
      // A rescued chick may be following Buksir on the high road.
      if (b.z < 13) continue;
      const pos = projection(lens, b.x, deck(b.x, b.z) + chickPose(g, i, t).hop, b.z);
      const size = (p.finished[3] ? 5.86 : 6.86) * pos.factor;
      ctx.drawImage(images.props, 768, 384, 384, 384, pos.x - size / 2, pos.y - size / 2, size, size);
    }
  }
  const beat = replyLight(g, job);
  const lamp = yard
    ? projection(lens, beacon.x, 5.49, beacon.z)
    : projection(lens, 42, deck(42, 16.95) + 1.02, 16.41);
  if (!yard) {
    const pos = projection(lens, 42, deck(42, 16.95) + 0.42 + beat * 0.48, 16.95);
    const size = 6.86 * pos.factor;
    ctx.drawImage(images.props, 384, 384, 384, 384, pos.x - size / 2, pos.y - size / 2, size, size);
  }
  if (beat > 0) {
    const radius = (yard ? 2.45 : 1.55) * lamp.factor;
    const glow = ctx.createRadialGradient(lamp.x, lamp.y, 0, lamp.x, lamp.y, radius);
    glow.addColorStop(0, '#fffae8');
    glow.addColorStop(0.24, '#ffce6199');
    glow.addColorStop(1, '#ff882200');
    ctx.globalAlpha = beat * (yard ? 1 : 0.64);
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = glow;
    ctx.fillRect(lamp.x - radius, lamp.y - radius, 2 * radius, 2 * radius);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }
  for (let i = 0; i < 4; i++) {
    const u = (t * 0.059 + i * 0.039) % 1;
    const pos = projection(
      lens,
      lens.x + (yard ? -14 : 11) + (u - 0.5) * 49,
      8.29 + 0.79 * Math.sin(i * 4.58 + t * 0.74),
      lens.z + 14 + i * 0.6,
    );
    const side = (pos.factor * 160) / 56;
    ctx.drawImage(
      images.actors,
      Math.sin(t * 8.12 + i * 2.52) > 0 ? 480 : 320,
      1504,
      160,
      160,
      pos.x - side / 2,
      pos.y - side * 0.74,
      side,
      side,
    );
  }
  ctx.restore();
}
