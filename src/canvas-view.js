import { drawLocals } from './canvas-neighbours.js';
import { streetLens } from './direction.js';
import { isPort } from './port.js';
import { canvasPort } from './canvas-port.js';
import { paintScene } from './canvas-story.js';
import { cellW, cellH, boards } from './storyboard.js';
import { answer } from './direction.js';
import { STATION, YARD, travelX, TICK, openLane } from './town.js';
import { beat, bridgeFollow, duskAmount, landing, smooth, styles, walking } from './motion.js';
import { clamp, RANGE } from './game.js';

// These images were rendered from our Three.js scene. Only browsers without
// a working WebGL context fetch them. All rules and input still use Harbour.
const sin = Math.sin(0.592),
  cos = Math.cos(0.592);
const full = Math.PI * 2;
const stepFrame = (gait) => (Math.abs(Math.sin(gait)) < 0.32 ? 0 : Math.sin(gait) > 0 ? 1 : 2);

export function createCanvasView(canvas, problem) {
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('Canvas 2D unavailable');
  let ready = false;
  const start = document.getElementById('start');
  start.disabled = true;
  const images = {};
  const portrait = () => canvas.clientWidth <= canvas.clientHeight;
  const order = portrait() ? ['portrait', 'cover'] : ['cover', 'portrait'];
  function load(name) {
    return new Promise((resolve, reject) => {
      const img = (images[name] = new Image());
      img.onload = resolve;
      img.onerror = reject;
      img.src = './' + name + '.webp';
    });
  }
  Promise.all(
    [
      order[0],
      'quay',
      'harbour',
      'outer',
      'props',
      'west',
      'actors',
      'locals',
      'island',
      order[1],
      ...Object.keys(boards),
    ].map(load),
  )
    .then(() => {
      ready = true;
      start.disabled = false;
    })
    .catch(() => {
      problem.textContent =
        'Не удалось загрузить графику. Открой опубликованную игру в браузере или загрузи страницу ещё раз.';
      problem.hidden = false;
    });

  const waves = [];
  function onEvent(e, t) {
    if (e.type === 'bark') waves.push({ ...e, t });
  }
  function oval(x, y, rx, ry, c, stroke = false) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, full);
    if (stroke) {
      ctx.strokeStyle = c;
      ctx.stroke();
    } else {
      ctx.fillStyle = c;
      ctx.fill();
    }
  }
  function render(g, title, t, zoom, photo) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const px = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2300000 / (w * h)));
    const width = Math.round(w * px),
      height = Math.round(h * px);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#193749';
    ctx.fillRect(0, 0, width, height);
    if (!ready) return;
    if (!title && isPort(g)) {
      waves.length = 0;
      return canvasPort(ctx, images, g, width, height, t);
    }
    const fit = (img, scale, opacity = 1) => {
      const dx = img.width * scale,
        dy = img.height * scale;
      ctx.globalAlpha = opacity;
      ctx.drawImage(img, (width - dx) / 2, (height - dy) / 2, dx, dy);
      ctx.globalAlpha = 1;
    };
    if (!title) {
      const bath = ['arrival', 'bath', 'lookout'].includes(g.phase);
      const wide = bath ? (g.phase === 'arrival' ? smooth(g.age / 1.35) : 1) : 0;
      const mid = travelX(g),
        west = smooth(-mid / 10.64);
      const lens = streetLens(g, width / height, mid, west, bridgeFollow(g), wide);
      const center = lens.x,
        scale = height / lens.h;
      const dusk = duskAmount(g);
      ctx.save();
      ctx.translate(width / 2 - center * scale, height / 2 + (lens.y * cos - lens.z * sin) * scale);
      ctx.scale(scale, scale);
      ctx.drawImage(images.quay, -15, -18, 30, 36);
      ctx.drawImage(images.west, 0, 0, 1854, 1728, -46.5, -18, 38.625, 36);
      // The return plate removes Zina and the rug from the pier.
      if (g.phase === 'homeward' || g.phase === 'reply') {
        ctx.drawImage(
          images.doorstep,
          cellW + (cellW - 432) / 2,
          cellH * 2 + cellH / 2 - 185,
          432,
          270,
          STATION - 4.5,
          -185 / 48,
          9,
          270 / 48,
        );
      }
      if (g.water > 0.01) {
        ctx.lineWidth = 0.034;
        for (const [x, z, r] of [
          [0, 5.318, 6.795],
          [STATION, 5.137, 5.785],
          [YARD, 5.137, 5.785],
        ]) {
          const y = z * sin + 0.45 - 0.462 * g.water;
          ctx.fillStyle = 'rgba(65,132,165,' + 0.436 * g.water + ')';
          ctx.fillRect(x - r, y, 2 * r, 0.452 * g.water);
          for (let i = 0; i < 20; i++) {
            const phase = t * 1.656 + i * 3.617;
            ctx.globalAlpha = g.water * (0.532 + 0.371 * Math.sin(phase));
            oval(
              x - r + (0.5 + i) * r * 0.1,
              y + 0.056 * Math.cos(phase),
              0.169 + 0.108 * Math.sin(phase * 3),
              0.023,
              '#ffecdb',
            );
          }
          ctx.globalAlpha = 1;
        }
      }
      if (!openLane(g)) {
        ctx.fillStyle = '#b7593b';
        ctx.fillRect(-8.491, -2.36, 0.196, 2.127);
        ctx.fillStyle = '#f0bd83';
        ctx.fillRect(-8.476, -2.35, 0.104, 1.58);
      }
      if (g.timer !== null)
        for (let i = 0; i < 3; i++) {
          if (g.timer >= TICK * i) {
            oval(YARD + (i - 1) * 0.467, -1.635, 0.231, 0.221, '#f99e3750');
            oval(YARD + (i - 1) * 0.467, -1.635, 0.131, 0.121, '#fff993');
          }
        }
      if (g.photo && photo) {
        ctx.save();
        ctx.translate(STATION + 0.192, -1.041);
        ctx.rotate(0.106);
        ctx.fillStyle = '#ffedda';
        ctx.fillRect(-0.366, -0.41, 0.732, 0.82);
        ctx.drawImage(photo, -0.322, -0.37, 0.645, 0.642);
        ctx.restore();
      }
      // Draw only a few flecks over the static water. Keep their positions
      // in world coordinates while following the last house up the bridge.
      for (let i = 0; i < 94; i++) {
        const s = i % 2 ? 1 : -1,
          z = ((i * 3.93) % 23) - 12;
        let x = s * (7.21 + Math.abs(Math.cos(i * 11)) * 5);
        if (z > 6.36 || z < -9) x = 8.23 * Math.sin(i * 11);
        if (i < 18) x = s * (1.93 + 0.26 * Math.cos(i));
        const y = i < 18 ? -2.182 - i * 0.111 : z;
        const wave = 0.5 + 0.5 * Math.sin(1.829 * t + i * 5.77);
        ctx.globalAlpha = 0.72 * wave;
        oval(x, y + wave * 0.117, 0.058 + 0.172 * wave, 0.023, i < 18 ? '#ffcf68' : '#c3efde');
      }
      ctx.globalAlpha = 1;
      for (const q of g.tracks) {
        ctx.save();
        ctx.translate(q.x, q.z * sin);
        ctx.scale(1, sin);
        ctx.rotate(-q.yaw);
        ctx.translate(q.side * 0.086, 0);
        const s = 0.67 * (1 - smooth((g.time - q.born - 1.644) / 1.603));
        ctx.scale(s, s);
        const color = q.white ? '#ffefdab0' : '#42283999';
        oval(0, -0.041, 0.094, 0.084, color);
        for (let i = 0; i < 4; i++)
          oval((i - 1.5) * 0.064, 0.089 - Math.abs(i - 1.5) * 0.043, 0.028, 0.039, color);
        ctx.restore();
      }
      const spot = g.guide,
        dog = g.dog;
      if (spot && Math.hypot(dog.x - spot.x, dog.z - spot.z) > 0.96) {
        ctx.globalAlpha = 0.78 + Math.sin(t * 4) * 0.21;
        for (const s of [-1, 1]) {
          const x = spot.x + s * 0.237,
            y = (spot.z + s * 0.155) * sin;
          oval(x, y, 0.157, 0.083, '#fff9d1');
          for (let k = 0; k < 4; k++)
            oval(x + (k - 1.5) * 0.117, y - 0.13 + Math.abs(k - 1.5) * 0.032, 0.05, 0.043, '#fff9d1');
        }
        ctx.globalAlpha = 1;
      }
      if (bath) {
        const span = 6.3 * (g.phase === 'arrival' ? Math.min(1, g.age / 0.56) : 1);
        ctx.fillStyle = '#ae692d';
        ctx.fillRect(-span, -0.935, 2 * span, 0.155);
        ctx.fillStyle = '#ffe3a0';
        for (let x = -span; x < span - 0.1; x += 0.345) ctx.fillRect(x, -0.936, 0.083, 0.124);
        if (span > 3.1)
          for (let k = 0; k < 3; k++) {
            ctx.lineWidth = 0.117;
            oval(2.97, -0.819 - k * 0.084, 0.369 - k * 0.029, 0.212, '#ffd688', true);
          }
      }
      ctx.lineWidth = 0.033;
      for (let i = waves.length - 1; i >= 0; i--) {
        const v = waves[i],
          age = (g.time - v.t) / 0.53;
        if (age < 0 || age >= 1) {
          waves.splice(i, 1);
          continue;
        }
        const r = 0.52 + (RANGE - 0.52) * Math.min(1, age * 1.41);
        ctx.globalAlpha = clamp((1 - age) * 2.1, 0, 1);
        oval(v.x, v.z * sin, r, r * sin, '#fffdd2', true);
      }
      ctx.globalAlpha = 1;
      const draw = (u, v, w, h, x, y, anchor) => {
        ctx.drawImage(images.actors, u, v, w, h, x - w / 112, y - anchor / 56, w / 56, h / 56);
      };
      const perch = g.timer === null ? 0 : smooth((g.timer - 0.238) / 1.871);
      draw(
        320 + 160 * (Math.floor(t * 5) % 2),
        1504,
        160,
        160,
        YARD - 1.6 + perch * 2.617 - 1.383 * Math.sin(Math.PI * perch),
        -3.365 + perch * 4.295 - (g.time < g.shyUntil ? 1 : 0),
        119,
      );
      drawLocals(ctx, images, g, t, false);
      const actors = [...g.houses, dog];
      const calling = g.phase === 'call' || g.phase === 'return';
      if (calling) actors.push(g.baker);
      for (const actor of actors.sort((a, b) => a.z - b.z)) {
        const { x, z } = actor,
          y = z * sin;
        if (actor === dog) {
          const direction = ((Math.round((actor.yaw * 8) / full) % 8) + 8) % 8;
          const frame =
            g.time - g.lastBark < 0.3 ? 3 : actor.speed > 0.12 ? stepFrame(actor.gait * 1.396) : 0;
          draw(direction * 160, 864 + frame * 160, 160, 160, x, y, 119);
        } else if (actor === g.baker) {
          draw((Math.floor(t * 6) % 2) * 160, 1504, 160, 160, x, y, 119);
        } else {
          const index = g.houses.indexOf(actor),
            mode = actor.mode;
          const cycle = beat(actor);
          const stride = walking(mode) ? Math.sin(cycle) : 0;
          let frame = walking(mode) ? stepFrame(cycle) : 0;
          if (mode === 'waiting') frame = 3;
          if (mode === 'bump' && actor.age > 0.52 && actor.age < 1.38) frame = 4;
          if (index === 2 && ['approach', 'cross', 'safe'].includes(mode)) frame += 4;
          const behind =
            g.phase !== 'arrival' &&
            z > dog.z &&
            z - dog.z < 3.03 &&
            Math.abs(x - dog.x) < (index === 1 ? 1.14 : 1.41);
          oval(x - 0.36, y - 0.05, index === 1 ? 0.92 : 1.21, 0.39, '#1c203440');
          ctx.save();
          if (behind) ctx.globalAlpha = 0.4;
          const style = styles[actor.id];
          const crouch = actor.squash * style.squash * (actor.jump ? 1.39 : 1) + landing(actor) * 0.139;
          const hop = style.bounce * stride * stride;
          ctx.translate(x, y - cos * actor.height - hop);
          ctx.rotate(style.roll * stride * 0.353);
          ctx.scale(1 + crouch * 0.294, 1 - crouch * 0.612);
          ctx.scale(56 / 50, 56 / 50);
          draw(frame * 256, index * 288, 256, 288, 0, 0, 228);
          if ((index === 0 && g.houses.length === 2) || index === 2) {
            const ay = (index === 2 ? -2.9 : -3.052) + (mode === 'waiting' ? 0.617 : 0);
            for (let i = 0; i < 6; i++) {
              const u = (t * 0.535 + i / 6) % 1,
                r = 0.188 * Math.sin(Math.PI * u);
              oval((index === 2 ? 0.512 : -0.762) - u * u, ay - u * 0.687, r * 1.29, r * 0.782, '#ffefd4c7');
            }
          }
          ctx.restore();
        }
      }
      if (calling) {
        const v = g.phase === 'return' ? clamp(g.age / 1.15, 0, 1) : 0;
        draw(
          320 + 160 * (Math.floor(t * 5) % 2),
          1504,
          160,
          160,
          -0.31 + 0.3 * Math.sin(t * 2.6) - 1.29 * v,
          -0.65 - 1.45 * v,
          119,
        );
      }
      ctx.restore();
      if (dusk > 0) {
        ctx.globalAlpha = 0.166 * dusk;
        ctx.fillStyle = '#be5035';
        ctx.fillRect(0, 0, width, height);
        ctx.globalAlpha = 1;
      }
      if (g.phase === 'lookout' || g.phase === 'back') {
        const a = g.phase === 'back' ? 1 - smooth(g.age / 0.864) : clamp((g.age - 0.18) / 1.28, 0, 1);
        // Same orthographic crop as the final WebGL shot, from an
        // overscanned plate of 24 by 30 world units.
        const ratio = Math.max(
          width / images.island.width,
          height / images.island.height,
          (Math.min(width / 13.33, height / 8.91) * 24) / images.island.width,
        );
        fit(images.island, ratio, a);
        for (const age of answer(g)) {
          const size = (images.island.width * ratio) / 24;
          ctx.lineWidth = 2;
          ctx.globalAlpha = 1 - smooth(age / 0.73);
          oval(
            width / 2 - (3 - age * 2.7) * size,
            height / 2 + 1.692 * size,
            (0.23 + age * 2.5) * size,
            (0.092 + age * 0.75) * size,
            '#ffe7a9',
            true,
          );
        }
        ctx.globalAlpha = 1;
      }
    }
    if (!title) paintScene(ctx, images, g, photo, width, height);
    if (title || zoom < 1) {
      const cover = portrait() ? images.portrait : images.cover;
      fit(cover, Math.max(width / cover.width, height / cover.height), title ? 1 : 1 - zoom);
    }
  }
  return {
    render,
    onEvent,
    get loading() {
      return !ready;
    },
  };
}
