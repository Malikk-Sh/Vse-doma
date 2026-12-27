import { HEIGHT } from './terrain.js';
import { track, stops, tramPose, houseFoot } from './tram.js';
const sides = [-1, 1];
export function drawTram(ctx, sheet, g, time, y) {
  const t = g.port.tram;
  const { w, z, sway, driver, moving, kitchen, rock, phase, travel } = tramPose(t, g.time);
  const carY = y(track, HEIGHT);
  const homeX = stops[0],
    homeY = y(z, HEIGHT);
  const lift = w.lift * 0.77 + 0.079 * Math.abs(sway);
  const radius = (x, v, w, h, col) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(x, v, w, h, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  function cut(i, x, v, rot = 0) {
    ctx.save();
    ctx.translate(x, v);
    ctx.rotate(rot);
    ctx.drawImage(sheet, 480 * i, 1024, 480, 384, -4, -318 / 60, 8, 384 / 60);
    ctx.restore();
  }
  function figure(i, x, v) {
    ctx.drawImage(sheet, i * 160, 1408, 160, 192, x - 1.25, v - 166 / 64, 2.5, 3);
  }
  ctx.drawImage(sheet, 0, 0, 1920, 1024, -2.5, -38, 60, 32);
  radius(homeX, homeY, 3, 0.96, '#28152775');
  if (w.toe > 0)
    for (const s of sides) {
      const foot = houseFoot(phase, travel, s);
      const v = y(z + 0.94 + foot.z, HEIGHT + foot.up - 0.37 * (1 - w.toe));
      ctx.drawImage(sheet, 1710, 1270, 120, 105, homeX + s * 1.85 - 1, v - 1.2, 2, 1.75);
    }
  cut(w.lit > 0.3 ? 2 : 1, homeX, y(z, HEIGHT + lift), -0.043 * sway);
  ctx.drawImage(
    sheet,
    1497,
    1300,
    184,
    78,
    homeX - 1.525,
    y(z + 1.68, HEIGHT + 0.84 * lift + w.knock * 0.176) - 0.7,
    184 / 60,
    1.3,
  );
  const wave = Math.floor(time * 3.1) % 2;
  figure(w.closed ? 11 : g.dog.z < -29 ? 9 + wave : 8, homeX - 1.112, y(z + 0.106, HEIGHT + lift + 0.386));
  for (const s of sides) {
    if (s > 0 && w.lit < 0.2) continue;
    for (let j = 0; j < 3; j++) {
      const u = (time * 0.74 + j * 0.333) % 1;
      radius(
        homeX + s * 0.415 + 0.071 * Math.sin(u * 6 + j),
        y(z + 0.813, HEIGHT + lift + 1.73 + u * 0.677),
        0.062 * (1 - u),
        0.112 * (1 - u),
        '#ffeccdcc',
      );
    }
  }
  const onFoot = moving || t.story === 'waiting';
  const drawDriver = () => {
    const i =
      t.story === 'waiting'
        ? g.dog.z < -29
          ? wave
          : 0
        : moving
          ? (kitchen ? 6 : 4) + (Math.floor(time * 3.9) % 2)
          : kitchen
            ? 3
            : 2;
    const step = kitchen ? Math.max(0, Math.min(1, -driver.z - 31.97)) * (0.37 + lift) : 0;
    figure(i, driver.x, y(driver.z, HEIGHT + step));
  };
  if (onFoot || kitchen) drawDriver();
  cut(0, t.x, carY, -rock);
  for (const s of sides) {
    const light = s === t.dir && t.dest !== null ? 1.12 : 0.53;
    const x = t.x + 2.39 * s,
      v = carY + 0.122;
    const glow = ctx.createRadialGradient(x, v, 0, x, v, 0.58);
    glow.addColorStop(0, 'rgba(255,230,136,' + light + ')');
    glow.addColorStop(1, '#ffb93700');
    radius(x, v, 0.58, 0.58, glow);
    if (t.stop + s < 0 || t.stop + s > 2) continue;
    ctx.save();
    ctx.translate(t.x + 1.444 * s, carY - 0.051);
    ctx.scale(s, 0.6);
    ctx.fillStyle = s < 0 ? '#ab3727' : '#195f70';
    ctx.fillRect(-0.46, -0.69, 0.92, 1.38);
    ctx.lineWidth = 0.11;
    ctx.strokeStyle = '#ffecc3';
    ctx.beginPath();
    ctx.moveTo(-0.267, 0);
    ctx.lineTo(0.26, 0);
    ctx.moveTo(-0.031, -0.28);
    ctx.lineTo(0.26, 0);
    ctx.lineTo(-0.031, 0.28);
    ctx.stroke();
    ctx.restore();
  }
  if (!onFoot && !kitchen) drawDriver();
}
