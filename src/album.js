import poses from './poses.webp';
import { LENS, FLASH, portrait, district, TICK } from './town.js';
import { smooth } from './motion.js';
import { clamp } from './math.js';

const size = 512;
function stock() {
  const paper = document.createElement('canvas');
  paper.width = paper.height = size;
  return paper;
}
function ellipse(ctx, x, y, r, w, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, r, w, 0, 0, Math.PI * 2);
  ctx.fill();
}
// The camera faces the sea. Paint the distant shore just once and use
// exactly the same negative for the moving viewfinder and the final exposure.
function backdrop() {
  const el = stock(),
    ctx = el.getContext('2d');
  let seed = 870;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const sky = ctx.createLinearGradient(0, 0, 0, 350);
  sky.addColorStop(0, '#386085');
  sky.addColorStop(0.51, '#f1a181');
  sky.addColorStop(0.65, '#ffde87');
  sky.addColorStop(0.66, '#35647a');
  sky.addColorStop(0.98, '#46929b');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 512);
  ellipse(ctx, 119, 203, 62, 62, '#fff5b4');
  const path = (coordinates, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < coordinates.length; i += 2) ctx.lineTo(coordinates[i], coordinates[i + 1]);
    ctx.closePath();
    ctx.fill();
  };
  path(
    [
      0, 228, 0, 187, 41, 193, 80, 224, 184, 221, 238, 199, 254, 214, 287, 194, 336, 196, 401, 144, 426, 151,
      477, 116, 512, 136, 512, 231,
    ],
    '#835f71',
  );
  path([241, 227, 362, 193, 428, 162, 502, 169, 512, 161, 512, 227], '#474761');
  for (let i = 0; i < 1100; i++) {
    const x = rand() * 550 - 50,
      y = rand() * 352,
      w = 4 + rand() * 67;
    const sea = y > 233;
    const reflection = Math.abs(x - 94) < 62 * rand();
    path(
      [
        x,
        y,
        x + w,
        y - w * (sea ? 0.042 : 0.187),
        x + w * 0.85,
        y + 4 - w * (sea ? 0.042 : 0.186),
        x + 6,
        y + 7,
      ],
      sea ? (reflection ? '#ffd88d9a' : '#d6f1ec35') : i % 3 ? '#ffc48d24' : '#64467114',
    );
  }
  for (let i = 0; i < 7; i++) {
    const y = 347 + i * 27;
    ctx.fillStyle = ['#a86146', '#bd7e54', '#b37450'][i % 3];
    ctx.fillRect(0, y, 512, 27);
    ctx.fillStyle = '#774534';
    ctx.fillRect(0, y, 512, 2);
    for (let j = 0; j < 28; j++) {
      ctx.fillStyle = j % 3 ? '#fbd99129' : '#692e3620';
      ctx.fillRect(rand() * 512, y + 2 + rand() * 22, 8 + rand() * 72, 1 + rand() * 3);
    }
  }
  ctx.strokeStyle = '#ffcb84';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-2, 269);
  ctx.quadraticCurveTo(264, 396, 515, 269);
  ctx.stroke();
  for (const x of [19, 497]) {
    ctx.fillStyle = '#603838';
    ctx.fillRect(x - 18, 227, 36, 145);
    ellipse(ctx, x, 227, 18, 6, '#ed9354');
    for (let k = 0; k < 3; k++) {
      ctx.fillStyle = '#ffbe77';
      ctx.fillRect(x - 21, 253 + k * 9, 42, 7);
    }
  }
  return el;
}
function develop(ctx, sky, atlas, subject) {
  ctx.drawImage(sky, 0, 0);
  const x = 256 + subject.x * 185;
  const scale = clamp(2.92 / (subject.z + 0.27), 0.69, 2.25);
  const bottom = 447 + (scale - 1) * 127;
  ellipse(ctx, x, bottom - 5, 82 * scale, 16 * scale, '#49273c77');
  const row = subject.bark ? 3 : subject.gait;
  const side = 512 * scale;
  ctx.drawImage(
    atlas,
    subject.direction * 256,
    row * 256,
    256,
    256,
    x - side * 0.5,
    bottom - (side * 216) / 256,
    side,
    side,
  );
  if (subject.seagull) {
    const f = smooth((subject.time - LENS) / (FLASH - LENS));
    const col = 1 + (Math.floor(subject.time * 8) % 3);
    ctx.drawImage(
      atlas,
      col * 256,
      1024,
      256,
      256,
      489 - 267 * f,
      254 - 169 * f + 17 * Math.cos(subject.time * 16),
      362,
      362,
    );
  }
}
function savePrint(old, newest, paired) {
  const card = document.createElement('canvas');
  card.width = paired ? 1224 : 580;
  card.height = paired ? 726 : 622;
  const ctx = card.getContext('2d');
  ctx.fillStyle = '#15364a';
  ctx.fillRect(0, 0, card.width, card.height);
  function mount(img, x, y, angle, paper) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.shadowColor = '#081d2b88';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = paper;
    ctx.fillRect(-290, -311, 580, 622);
    ctx.shadowColor = 'transparent';
    ctx.drawImage(img, -256, -277);
    ctx.font = 'italic bold 26px Georgia, serif';
    ctx.fillStyle = '#5e4937';
    ctx.textAlign = 'center';
    ctx.fillText('Рыбья коса', 0, 280);
    ctx.restore();
  }
  if (paired) mount(old, 323, 364, -0.054, '#ecd3a9');
  mount(newest, paired ? 900 : 290, paired ? 362 : 311, paired ? 0.049 : 0, '#fff0ce');
  const link = document.createElement('a');
  link.href = card.toDataURL('image/png');
  link.download = paired ? 'vse-doma-pair.png' : 'vse-doma-photo.png';
  document.body.append(link);
  link.click();
  link.remove();
}
export function album() {
  const atlas = new Image(),
    sky = backdrop(),
    wrap = document.getElementById('album');
  const old = document.getElementById('memory'),
    newest = document.getElementById('print');
  const frame = newest.getContext('2d'),
    oldFrame = old.getContext('2d');
  const badge = document.getElementById('place');
  let loaded = false,
    previous = null,
    place,
    entered;
  const save = document.getElementById('savePrint');
  save.onclick = () => {
    savePrint(old, newest, wrap.classList.contains('pair'));
    save.blur();
  };
  atlas.onload = () => {
    loaded = true;
    oldFrame.filter = 'sepia(54%) contrast(88%) brightness(92%)';
    oldFrame.drawImage(sky, 0, 0);
    oldFrame.drawImage(atlas, 1024, 1024, 512, 512, 0, 0, 512, 512);
    oldFrame.filter = 'none';
    const fade = oldFrame.createRadialGradient(252, 251, 103, 251, 250, 362);
    fade.addColorStop(0, '#ffcd6720');
    fade.addColorStop(1, '#52261bb7');
    oldFrame.fillStyle = fade;
    oldFrame.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 301; i++) {
      oldFrame.fillStyle = i % 2 ? '#fffbd356' : '#431f1745';
      oldFrame.fillRect((i * 37.79) % 511, (i * 73.738) % 511, 1.3, 1.72);
    }
  };
  atlas.src = poses;
  const lens = stock(),
    lensCtx = lens.getContext('2d');
  const preview = document.getElementById('preview');
  const flash = document.getElementById('flash');
  function update(g, title) {
    const scene = district(g);
    if (place !== scene || g.time < entered || title || g.phase === 'wake' || g.phase === 'back') {
      entered = g.time;
      badge.textContent = scene;
      place = scene;
    }
    const visible =
      !title &&
      ['call', 'port', 'rescue', 'walk', 'herd', 'bath', 'homeward'].includes(g.phase) &&
      !(g.phase === 'bath' && g.leapAt != null) &&
      !g.card &&
      g.timer === null;
    const a = g.time - entered;
    badge.style.opacity = visible ? String(smooth(a / 0.263) * (1 - smooth((a - 1.693) / 0.527))) : '0';
    if (!loaded) return;
    if (g.photo !== previous) {
      if (g.photo) develop(frame, sky, atlas, g.photo);
      previous = g.photo;
    }
    const view = g.timer !== null && g.timer >= LENS && !title;
    const mode = title ? '' : view ? 'lens' : g.card?.type || '';
    const hasPair = mode === 'memory' && g.photo;
    const style = mode + (hasPair ? ' pair' : '');
    if (wrap.className !== style) wrap.className = style;
    if (!mode) {
      flash.style.opacity = '0';
      return;
    }
    if (view) {
      develop(lensCtx, sky, atlas, portrait(g));
      const ctx = preview.getContext('2d');
      ctx.drawImage(lens, 0, 0);
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#fffbddb5';
      for (const i of [1, -1])
        for (const j of [1, -1]) {
          ctx.beginPath();
          ctx.moveTo(256 + 214 * i, 256 + 153 * j);
          ctx.lineTo(256 + 214 * i, 256 + 214 * j);
          ctx.lineTo(256 + 153 * i, 256 + 214 * j);
          ctx.stroke();
        }
      for (let i = 0; i < 3; i++)
        ellipse(ctx, 218 + i * 38, 36, 11, 11, i * TICK <= g.timer ? '#ffe383' : '#192e3d');
      ctx.fillStyle = '#ffe383';
      ctx.fillRect(0, 504, (512 * (g.timer - LENS)) / (FLASH - LENS), 8);
    }
    const age = g.card?.age ?? 0;
    wrap.style.setProperty('--reveal', mode === 'lens' ? 1 : smooth((age - 0.05) / 0.33));
    flash.style.opacity = mode === 'print' ? String(0.9 * (1 - smooth(age / 0.305))) : '0';
  }
  return {
    update,
    get print() {
      return loaded ? (previous ? newest : old) : null;
    },
  };
}
