import * as T from 'three';

// Short tapered brush strokes, generated once. A seeded brush keeps marks
// fixed on the object while the camera and the articulated parts move.
function brush(w, h, seed) {
  const surface = document.createElement('canvas');
  surface.width = w;
  surface.height = h;
  const ctx = surface.getContext('2d');
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = (arr) => arr[Math.floor(r() * arr.length)];
  function path(points, col, alpha) {
    ctx.beginPath();
    for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.globalAlpha = alpha;
    ctx.fill();
  }
  function mark(x, y, size, width, angle, color, opacity) {
    const u = Math.cos(angle),
      v = Math.sin(angle);
    ctx.setTransform(u, v, -v, u, x, y);
    path(
      [
        0,
        0,
        size * 0.21,
        -width * 0.4,
        size * 0.17,
        -width * 0.54,
        size * 0.88,
        -width * 0.48,
        size,
        -width * 0.32,
        size * 0.81,
        -width * 0.14,
        size * 1.03,
        -width * 0.18,
        size * 0.86,
        width * 0.2,
        size * 0.92,
        width * 0.34,
        size * 0.51,
        width * 0.5,
        size * 0.07,
        width * 0.35,
        size * 0.23,
        width * 0.12,
      ],
      color,
      opacity,
    );
    ctx.resetTransform();
  }
  function ground(c) {
    ctx.globalAlpha = 1;
    ctx.fillStyle = c;
    ctx.fillRect(0, 0, w, h);
  }
  function finish() {
    const t = new T.CanvasTexture(surface);
    t.colorSpace = T.SRGBColorSpace;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = 2;
    return t;
  }
  return { ctx, r, pick, mark, path, ground, finish };
}

export function paintModel() {
  const { ground, r, mark, finish } = brush(512, 512, 913);
  ground('#f3efe9');
  for (let i = 0; i < 6300; i++) {
    const scale = i < 800 ? 1 : 0.4;
    mark(
      r() * 580 - 59,
      r() * 537,
      scale * (20 + r() * 92),
      scale * (1 + r() * 22),
      -0.82 + r() * 0.37,
      r() < 0.57 ? '#fffdfa' : '#635676',
      r() * 0.144,
    );
  }
  return finish();
}

export function paintQuay() {
  const w = 1536,
    h = 1088;
  const { ground, r, mark, path, pick, finish } = brush(w, h, 782);
  ground('#535d74');
  const slabs = ['#858696', '#898da3', '#8889a0', '#848598', '#938e96', '#82869c', '#9e969a', '#8691a3'];
  for (let row = 0; row < 14; row++) {
    const y = row * 80;
    let x = -r() * 130;
    while (x < w) {
      const a = 85 + Math.round(r() * 77),
        b = 2 + r() * 3;
      path(
        [
          x + b,
          y + 2,
          x + a - 7,
          y + 1,
          x + a - 1,
          y + 7,
          x + a - 3,
          y + 75,
          x + a - 9,
          y + 79,
          x + 7,
          y + 78,
          x + 1,
          y + 73,
        ],
        pick(slabs),
        1,
      );
      path([x + a - 7, y + 2, x + a - 2, y + 7, x + a - 4, y + 68, x + a - 8, y + 50], '#ffdda3', 0.22);
      mark(x + 9, y + 75, r() * a, 4, 0.015, '#4b5360', 0.29);
      for (let j = 0; j < 12; j++)
        mark(
          x + 12 + r() * a * 0.59,
          y + 13 + r() * 58,
          13 + r() * 49,
          2 + r() * 21,
          -0.9 + r() * 0.5,
          pick(['#596886', '#e6cebc', '#696a77', '#fec782']),
          r() * 0.17,
        );
      x += a;
    }
  }
  for (let i = 0; i < 5100; i++)
    mark(
      r() * w,
      r() * h,
      8 + r() * 86,
      1 + r() * 12,
      -0.64 + r() * 0.59,
      pick(['#fee0bc', '#615e77', '#627a91', '#e99759']),
      r() * 0.187,
    );
  for (let i = 0; i < 41; i++) {
    const x = r() * w,
      y = r() * h;
    for (let j = 0; j < 17; j++)
      mark(
        x + r() * 108,
        y + r() * 37,
        r() * 117,
        1 + r() * 12,
        -0.06 + r() * 0.14,
        pick(['#49637e', '#4c516b', '#fcdda4', '#65758f']),
        r() * 0.312,
      );
  }
  // Fragmented lamplight, broken by the uneven paving.
  for (const x of [532, 1004]) {
    for (let i = 0; i < 257; i++) {
      const d = r(),
        u = (r() + r() - 1) * (49 + 136 * d);
      mark(
        x + u - 28,
        83 + d * (x < 700 ? 283 : 740),
        9 + r() * 91,
        2 + r() * 17,
        -0.18 + r() * 0.24,
        pick(['#fff1c4', '#ffb74c', '#ffbe7b']),
        (0.31 + r() * 0.59) * (1 - d),
      );
    }
  }
  return finish();
}

export function paintSea() {
  const { r, ground, pick, mark, finish } = brush(1024, 1024, 636);
  ground('#225d75');
  const colors = ['#154260', '#298397', '#5aaba7', '#50869e', '#25657f', '#113951'];
  for (let i = 0; i < 9700; i++) {
    const a = i < 870 ? 1 : 0.35;
    const color = pick(colors),
      x = r() * 1024,
      y = r() * 1024;
    const args = [a * (45 + r() * 205), a * (7 + r() * 40), -0.43 + r() * 0.42, color, 0.07 + r() * 0.488];
    mark(x, y, ...args);
    if (x > 770) mark(x - 1024, y, ...args);
    if (y < 120) mark(x, y + 1024, ...args);
    if (y > 990) mark(x, y - 1024, ...args);
  }
  for (let i = 0; i < 181; i++)
    mark(r() * 1024, r() * 1024, 12 + r() * 52, 1 + r() * 6, -r() * 0.27, '#bad0c4', r() * 0.61);
  const map = finish();
  map.repeat.set(16, 12);
  return map;
}

// A painted horizon becomes visible as the camera descends towards the island.
export function paintSunset() {
  const { ctx, ground, path, r, mark, pick, finish } = brush(1536, 768, 627);
  const grad = ctx.createLinearGradient(0, 0, 0, 768);
  for (const [offset, color] of [
    [0, '#394770'],
    [0.46, '#77557e'],
    [0.7, '#c56864'],
    [0.88, '#ff994a'],
    [1, '#ffda7c'],
  ])
    grad.addColorStop(offset, color);
  ground(grad);
  for (let i = 0; i < 1960; i++) {
    const y = 390 + r() * 370;
    mark(
      70 + r() * 1300,
      y,
      r() * 139 + 23,
      r() * 33 + 4,
      -0.54 + r() * 0.35,
      pick(y > 655 ? ['#ffbf68', '#ffab57', '#ffe185'] : ['#793b60', '#ed7c56', '#fca661', '#a46c82']),
      0.05 + r() * 0.16,
    );
  }
  for (let i = 0; i < 38; i++) {
    const x = 165 + r() * 1090,
      y = 488 + r() * 225;
    for (let j = 0; j < 14; j++)
      mark(
        x + r() * 117,
        y + r() * 28,
        r() * 82 + 20,
        7 + r() * 28,
        -0.43 + r() * 0.24,
        pick(['#fea675', '#f7966a', '#fc8960', '#b56b77']),
        0.14 + r() * 0.43,
      );
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#ffec98';
  ctx.beginPath();
  ctx.arc(722, 759, 52, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 11; i++)
    mark(641 + r() * 71, 731 + r() * 37, r() * 123, 2 + r() * 4, -0.021, '#ffb753', 0.48);
  for (const side of [-1, 1]) {
    let x = side < 0 ? 120 : 920;
    for (let j = 0; j < 6; j++) {
      const y = 709 + r() * 53;
      path(
        [x - 56, 768, x + 12, y + 27, x + 40, y + 21, x + 84, y, x + 109, y + 5, x + 164, 768],
        pick(['#9b6163', '#be7060', '#8c6371']),
        0.96,
      );
      path([x + 84, y, x + 112, y + 5, x + 164, 768, x + 107, 768], '#814f65', 0.46);
      x += 70 + r() * 19;
    }
  }
  return finish();
}

export function paintShimmer() {
  const { mark, pick, r, finish } = brush(1024, 512, 923);
  for (let i = 0; i < 4700; i++) {
    const u = r(),
      x = 512 + (r() + r() - 1) * (88 + 321 * u);
    mark(
      x - 31,
      u * 512,
      5 + r() * 89,
      1 + r() * 13,
      -0.057 + r() * 0.06,
      pick(['#ffd589', '#fd7040', '#fff197', '#e6885f']),
      (0.26 + r() * 0.65) * (1 - u),
    );
  }
  for (let i = 0; i < 980; i++)
    mark(r() * 1024, r() * 166, 10 + r() * 127, 2 + r() * 11, -0.045, '#ff9850', r() * 0.24);
  return finish();
}
