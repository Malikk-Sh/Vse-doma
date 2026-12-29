import { hullPanels } from './barge.js';
import { benchPose, launchPose, bootSwing } from './launch.js';
import { carpenter, boots, elevation, shipPoint } from './living-shore.js';

const panels = [];
hullPanels((color, points) => panels.push(['#' + color.toString(16).padStart(6, '0'), points]));
export function drawSlip(ctx, g, t, y, draw) {
  const q = launchPose(g, t);
  const local = (u, h, v) => {
    const p = shipPoint(u, v);
    return [p.x, y(p.z, h)];
  };
  const path = (color, points, width = 0) => {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(...points[i]);
    if (!width) {
      ctx.fillStyle = color;
      ctx.fill();
      ctx.closePath();
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = width || 0.011;
    ctx.stroke();
  };
  const disc = (color, [x, z], r, h = r) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, z, r, h, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  const gold = '#ffc140',
    rope = '#ffd68b',
    dark = '#32293b',
    milk = '#fff2dc',
    red = '#d85032';
  ctx.save();
  ctx.lineJoin = 'round';
  if (q.travel > 0.43)
    for (const s of [-1, 1])
      path(
        '#402934',
        [local(2.79, 0.58, s * 0.655), local(5.21, 0.58, s * 0.655), local(8.13, -0.08, s * 0.655)],
        0.118,
      );
  if (q.wave > 0 && q.wave < 1) {
    ctx.globalAlpha = 1 - q.wave;
    for (let i = 0; i < 32; i++) {
      const a = 2.399 * i;
      disc(
        milk,
        local(9.6 + (1.48 + q.wave * 2.3) * Math.sin(a), q.sea + 0.08, (0.88 + q.wave * 2.08) * Math.cos(a)),
        0.141,
        0.037,
      );
    }
    ctx.globalAlpha = 1;
  }
  const world = ([u, h, v]) => local(u + q.travel, h + q.y + v * q.roll, v);
  // Back-face cull in projection. Back rail first, then the deck and planking.
  for (const [color, pts] of panels) {
    const a = pts.map(world),
      [[x, z], [b, c], [d, e]] = a;
    if ((b - x) * (e - z) - (c - z) * (d - x) >= 0) continue;
    path(color, a);
  }
  const face = (c, ...pts) => path(c, pts.map(world));
  face('#f4ba77', [3.23, 1.42, 0.78], [4.8, 1.4, 0.78], [4.8, 2.32, 0.78], [3.23, 2.32, 0.78]);
  face('#b97744', [4.8, 1.4, 0.78], [4.8, 1.387, -0.78], [4.8, 2.32, -0.78], [4.8, 2.32, 0.78]);
  for (const a of [3.329, 4.039])
    face('#1d475c', [a, 1.81, 0.8], [a + 0.587, 1.81, 0.8], [a + 0.587, 2.2, 0.8], [a, 2.2, 0.8]);
  face('#783638', [2.987, 2.366, 0.94], [4.936, 2.366, 0.94], [4.936, 2.366, -0.94], [2.987, 2.366, -0.94]);
  path(dark, [world([4.55, 2.359, 0]), world([4.55, 2.99, 0])], 0.288);
  disc(red, world([4.55, 2.977, 0]), 0.189, 0.081);
  for (const u of [3.1, 5.04]) {
    path(rope, [world([u, 1.47, 1.11]), world([u, 0.851, 1.21])], 0.045);
    disc(dark, world([u, 0.851, 1.21]), 0.238);
    disc('#236a6c', world([u, 0.851, 1.21]), 0.102);
  }
  const ring = world([4.34, 1.898, 0.866]);
  for (let i = 0; i < 12; i++)
    disc(
      i % 4 < 2 ? milk : red,
      [ring[0] + 0.244 * Math.cos(0.524 * i), ring[1] + 0.23 * Math.sin(0.524 * i)],
      0.094,
    );
  path(rope, [local(5.24, 0.94, -1.34), world([0.42, 1.94, -0.4])], 0.038);
  const [x, z] = local(q.gull.s, q.gull.y, q.gull.u);
  disc(milk, [x, z - 0.186], 0.197, 0.157);
  disc(milk, [x - 0.113, z - 0.357], 0.147);
  disc(dark, [x - 0.132, z - 0.385], 0.028);
  disc(gold, [x - 0.256, z - 0.327], 0.084, 0.043);
  if (q.gull.wing > 0.04)
    path(
      '#b5c5db',
      [
        [x - 0.44, z - 0.19 + 0.213 * Math.sin(t * 14)],
        [x, z - 0.23],
        [x + 0.44, z - 0.19 + 0.213 * Math.sin(t * 14)],
      ],
      0.114,
    );
  draw(q.free > 0.41 ? 21 : 25, ...local(3.43, 0.596, 1.62), 0, 0.831);
  disc(gold, local(3.37, 0.838 + q.free * 0.52, 1.04 + q.free * 0.24), 0.135);
  const work = benchPose(g);
  const { x: cx, z: cz } = carpenter,
    up = elevation(cx, cz);
  const hand = [cx + 0.47, y(cz + 0.24, up + 1.481 - 0.587 * work.haul)];
  const load = [cx + 1.87 + work.sway, y(cz + 0.31, up + 1 + 0.527 * work.rise)];
  draw(work.glance > 0.4 ? 23 : 25, cx, y(cz, up), 0, 0.92);
  path(rope, [hand, [cx + 0.54, y(cz + 0.3, up + 2.6)], [cx + 2.1, y(cz + 0.3, up + 2.6)], load], 0.044);
  path(
    '#94522f',
    [
      [load[0] - 0.52, load[1]],
      [load[0] + 0.52, load[1]],
    ],
    0.272,
  );
  path('#246457', [[cx, y(cz, up + 1.2)], [cx + 0.21, hand[1] + 0.108], hand], 0.179);
  disc(rope, hand, 0.106);
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(boots.x + s * 0.221, y(boots.z, 1.93 + elevation(boots.x, boots.z)));
    ctx.rotate(-bootSwing(g, s > 0 ? 1 : 0));
    path(
      rope,
      [
        [0, 0],
        [0, 0.417],
      ],
      0.028,
    );
    ctx.fillStyle = gold;
    ctx.fillRect(-0.177, 0.306, 0.354, 0.393);
    disc(gold, [0.043, 0.678], 0.227, 0.133);
    path(
      dark,
      [
        [-0.144, 0.757],
        [0.227, 0.757],
      ],
      0.054,
    );
    ctx.restore();
  }
  ctx.restore();
}
