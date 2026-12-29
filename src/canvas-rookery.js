import { tip, windSock, trailProgress, islandHeight } from './rookery.js';

// Dynamic elements of the colony use the same path, breeze and clock
// as the 3D models. The still background includes only the spar.
export function windAndTracks(ctx, g, t, y, flash) {
  const w = windSock(t, g),
    f = g.port.flight;
  ctx.save();
  ctx.translate(w.x, y(w.z, w.y));
  ctx.rotate(-w.pitch * 0.84 - 0.55 * Math.sin(w.yaw));
  ctx.scale(Math.cos(w.yaw), 1);
  ctx.strokeStyle = '#392331';
  ctx.lineWidth = 0.039;
  ctx.beginPath();
  ctx.moveTo(0.468, -0.311);
  ctx.lineTo(0, 0);
  ctx.lineTo(0.468, 0.311);
  ctx.stroke();
  for (let i = 0; i < 5; i++) {
    const x = 0.465 + 0.31 * i,
      h = 0.325 - i * 0.042;
    ctx.fillStyle = i % 2 ? '#ffebc3' : '#e83b2a';
    ctx.beginPath();
    ctx.moveTo(x, -h);
    ctx.lineTo(x + 0.317, -h + 0.042);
    ctx.lineTo(x + 0.317, h - 0.042);
    ctx.lineTo(x, h);
    ctx.fill();
  }
  ctx.restore();
  if (f.phase === 'drawing')
    flash(tip.x, y(tip.z, islandHeight(tip.x, tip.z) + 0.05), 0.86 + 0.135 * Math.cos(4.4 * t));
  const u = trailProgress(g);
  if (u >= 1) return;
  ctx.fillStyle = '#ffebae';
  for (let i = 1; i < f.path.length; i++) {
    const { x, z, s } = f.path[i],
      a = f.path[i - 1];
    if (s / f.path.at(-1).s < u) continue;
    ctx.save();
    ctx.translate(x, y(z, islandHeight(x, z)));
    ctx.scale(1, 0.6);
    ctx.rotate(-Math.atan2(x - a.x, z - a.z));
    ctx.translate(i % 2 ? 0.076 : -0.076, 0);
    ctx.beginPath();
    ctx.ellipse(0, -0.028, 0.07, 0.058, 0, 0, Math.PI * 2);
    for (const j of [-1, 0, 1]) {
      ctx.moveTo(0.059 * j, 0.068 - 0.018 * j * j);
      ctx.arc(0.059 * j, 0.068 - 0.018 * j * j, 0.025, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.restore();
  }
}

// Bank and mirror the exposures of the rigged WebGL bird.
export function youngGull(ctx, props, x, v, b, t) {
  const column = b.air
    ? 2 + Math.round(1.5 + 1.5 * Math.sin(14 * (t + 2)))
    : Math.abs(Math.sin(b.yaw)) > 0.49
      ? 1
      : 0;
  ctx.save();
  ctx.translate(x, v);
  ctx.rotate(-(b.roll || 0) + 0.07 * Math.cos(6 * t));
  ctx.scale(Math.sin(b.yaw) < 0 ? -1 : 1, 1);
  ctx.drawImage(props, 192 * column, 3840, 192, 192, -96 / 91, -109 / 91, 192 / 91, 192 / 91);
  ctx.restore();
}
