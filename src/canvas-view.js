import { mix } from './math.js';
import { media } from './media.js';
import { bakerPose, bakeryFrame, exchange } from './market.js';
import { clamp, RANGE, WINDUP } from './game.js';
import { drawLocals } from './canvas-neighbours.js';
import { streetLens, direct } from './direction.js';
import { isPort } from './port.js';
import { canvasPort } from './canvas-port.js';
import { paintScene, paintLookout } from './canvas-story.js';
import { cellW, tallH, boards } from './storyboard.js';
import { STATION, YARD, travelX, TICK, openLane } from './town.js';
import { beat, bridgeFollow, duskAmount, landing, smooth, styles, walking } from './motion.js';

// These images were rendered from our Three.js scene. Only the 2D mode
// fetches them. All rules and input still use Harbour.
const sin = Math.sin(0.592),
  cos = Math.cos(0.592);
const full = Math.PI * 2;
const stepFrame = (gait) => (Math.abs(Math.sin(gait)) < 0.32 ? 0 : Math.sin(gait) > 0 ? 1 : 2);

export function createCanvasView(canvas, problem) {
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('Canvas 2D unavailable');
  let ready = false;
  const start = document.getElementById('start');
  if (problem) start.disabled = true;
  const images = {};
  const portrait = () => canvas.clientWidth <= canvas.clientHeight;
  const order = portrait() ? ['portrait', 'cover'] : ['cover', 'portrait'];
  function load(name) {
    return new Promise((resolve, reject) => {
      const img = (images[name] = new Image());
      img.onload = resolve;
      img.onerror = reject;
      img.src = media(name + '.webp');
    });
  }
  const loaded = Promise.all(
    [
      order[0],
      'quay',
      'bank',
      'lanes',
      'harbour',
      'ridge',
      'heights',
      'outer',
      'props',
      'west',
      'actors',
      'porch',
      'locals',
      'island',
      order[1],
      ...Object.keys(boards),
    ].map(load),
  )
    .then(() => {
      ready = true;
      if (problem && canvas.isConnected) start.disabled = false;
      return true;
    })
    .catch(() => {
      if (!problem || !canvas.isConnected) return false;
      problem.textContent =
        'Не удалось загрузить графику. Открой опубликованную игру в браузере или загрузи страницу ещё раз.';
      problem.hidden = false;
      return false;
    });

  const waves = [];
  function onEvent(e, t) {
    if (e.type === 'bark' && e.range !== 0) waves.push({ range: RANGE, ...e, t });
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
    for (let i = waves.length - 1; i >= 0; i--) {
      const age = g.time - waves[i].t;
      if (age < 0 || age >= 0.53) waves.splice(i, 1);
    }
    if (!title && isPort(g)) return canvasPort(ctx, images, g, width, height, t, waves);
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
      if (g.phase === 'bath') direct(g, width / height, lens);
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
          images.doorstep.height - tallH / 2 - 185,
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
      // The same yellow float rises up the stripes in the orthographic view.
      const gauge = 5.42 * sin + (0.474 - g.water * 0.61 - Math.sin(2.138 * t) * 0.031) * cos;
      ctx.lineWidth = 0.106;
      oval(YARD - 2.21, gauge, 0.243, 0.125, '#ffb52e', true);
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
      if (photo) {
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
        const r = 0.52 + (v.range - 0.52) * Math.min(1, age * 1.41);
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
      const baker = bakerPose(g);
      if (calling && baker.visible) actors.push(baker);
      for (const actor of actors.sort((a, b) => a.z - b.z)) {
        const { x, z } = actor,
          y = z * sin;
        if (actor === dog) {
          const direction = ((Math.round((actor.yaw * 8) / full) % 8) + 8) % 8;
          const frame =
            g.time - g.lastBark < 0.3 ? 3 : actor.speed > 0.12 ? stepFrame(actor.gait * 1.396) : 0;
          draw(direction * 160, 864 + frame * 160, 160, 160, x, y, 119);
        } else if (actor === baker) {
          const cycle = Math.floor(t * 6) % 2;
          const frame =
            baker.duck > 0.25
              ? 7
              : baker.stride > 0.15
                ? 6
                : baker.grab > 0.2
                  ? 5
                  : baker.dash > 0.22
                    ? 4
                    : cycle;
          draw(frame * 160, 1504, 160, 160, x, y - baker.jolt * 0.194, 119);
        } else {
          const index = g.houses.indexOf(actor),
            mode = actor.mode;
          const cycle = beat(actor);
          const stride = walking(mode) ? Math.sin(cycle) : 0;
          let frame = walking(mode) ? stepFrame(cycle) : 0;
          const gesture = exchange(actor);
          if (mode === 'waiting') {
            if (index === 0) frame = bakeryFrame(baker);
            if (index === 1) frame = gesture.offer > 0.22 ? 5 : stepFrame(t * 11);
          }
          if (mode === 'bump') {
            if (!index && gesture.flight > 0.85 && gesture.hand > 0.39) frame = 4;
            if (index === 1 && gesture.tip > 0.25) frame = 6;
          }
          if (index === 2 && ['approach', 'cross', 'safe'].includes(mode)) frame += 4;
          if (mode === 'wind') {
            const remaining = actor.jump ? 1 : 1 - actor.age / WINDUP;
            const radius = index === 1 ? 1.13 : 1.395;
            ctx.save();
            ctx.translate(x, y - 0.08);
            ctx.scale(1, sin);
            ctx.rotate(Math.atan2(actor.dz, actor.dx));
            ctx.lineWidth = 0.062;
            ctx.strokeStyle = actor.jump ? '#ffb444' : '#fff1ca';
            ctx.beginPath();
            ctx.arc(0, 0, radius, Math.PI * (1 - remaining), Math.PI * (1 + remaining));
            ctx.stroke();
            ctx.restore();
          }
          const behind =
            g.phase !== 'arrival' &&
            z > dog.z &&
            z - dog.z < 3.03 &&
            Math.abs(x - dog.x) < (index === 1 ? 1.14 : 1.41);
          oval(x - 0.36, y - 0.05, index === 1 ? 0.92 : 1.21, 0.39, '#1c203440');
          ctx.save();
          if (behind) ctx.globalAlpha = 0.4;
          const style = styles[actor.id];
          const crouch =
            actor.squash * style.squash * (actor.jump ? 1.39 : 1) + landing(actor, 0.034) * 0.139;
          const hop = style.bounce * stride * stride;
          // The baked high-angle boot extends below its ground origin.
          // Compensate in the air so the sole clears the painted rope.
          const lift = actor.jump ? 1.17 : cos;
          ctx.translate(x, y - lift * actor.height - hop);
          ctx.rotate(style.roll * stride * 0.353 + (actor.dx ?? 0) * actor.squash * 0.41);
          ctx.scale(1 + crouch * 0.294, 1 - crouch * 0.612);
          ctx.scale(56 / 50, 56 / 50);
          draw(frame * 256, index * 288, 256, 288, 0, 0, 228);
          if ((index === 0 && g.houses.length === 2) || index === 2) {
            const ay = (index === 2 ? -2.9 : -3.052) + (mode === 'waiting' ? 0.617 * (1 - baker.lift) : 0);
            for (let i = 0; i < 6; i++) {
              const u = (t * 0.535 + i / 6) % 1,
                r =
                  (0.188 + (index === 2 ? Math.max(0, landing(actor, 0.13)) * 0.22 : 0)) *
                  Math.sin(Math.PI * u);
              oval((index === 2 ? 0.512 : -0.762) - u * u, ay - u * 0.687, r * 1.29, r * 0.782, '#ffefd4c7');
            }
          }
          ctx.restore();
          if (!index && baker.ripple) {
            const dust = baker.ripple;
            for (const side of [-1, 1]) {
              for (let i = 0; i < 4; ++i) {
                const r = Math.sin(Math.PI * Math.sqrt(dust)) * (0.128 - 0.021 * i);
                oval(
                  x - 0.16 + side * (0.32 + dust * 0.44 + i * 0.115),
                  y + 0.782 - Math.sin(Math.PI * dust) * (0.092 + i * 0.074),
                  r,
                  r * 0.71,
                  '#fff3d4',
                );
              }
            }
          }
        }
      }
      for (const h of g.houses) {
        if (h.mode !== 'wind') continue;
        ctx.save();
        ctx.translate(h.x, h.z * sin - 0.08);
        ctx.scale(1, sin);
        ctx.rotate(Math.atan2(h.dz, h.dx));
        const reach = (h.id === 'kiosk' ? 1.28 : 1.54) + 0.57 * smooth(h.age / WINDUP);
        ctx.lineWidth = 0.094;
        ctx.strokeStyle = h.jump ? '#ffb444' : '#fff1ca';
        ctx.beginPath();
        ctx.moveTo(reach - 0.21, -0.29);
        ctx.lineTo(reach, 0);
        ctx.lineTo(reach - 0.21, 0.29);
        ctx.stroke();
        ctx.restore();
      }
      const bakery = g.houses[0];
      if (bakery.mode === 'bump') {
        const { flight } = exchange(bakery);
        if (flight > 0 && flight <= 0.85) {
          ctx.save();
          ctx.translate(0.94 - flight * 0.866, bakery.z * sin - 0.906 - Math.sin(Math.PI * flight) * 0.49);
          ctx.rotate(0.143 - 0.35 * Math.sin(Math.PI * flight));
          ctx.fillStyle = '#fff0d9';
          ctx.fillRect(-0.233, -0.29, 0.467, 0.58);
          ctx.fillStyle = '#bd5431';
          ctx.fillRect(-0.197, -0.224, 0.39, 0.068);
          ctx.fillStyle = '#68848d';
          ctx.fillRect(-0.197, -0.119, 0.199, 0.146);
          for (let j = 0; j < 3; j++) ctx.fillRect(-0.19, 0.076 + 0.058 * j, 0.38, 0.031);
          ctx.restore();
        }
      }
      if (calling && baker.lift <= 0.85) {
        const v = g.bakery.shut === null ? 0 : smooth((g.time - g.bakery.shut) / 0.61);
        draw(
          320 + 160 * (Math.floor(t * 5) % 2),
          1504,
          160,
          160,
          mix(baker.gullX, -1.62, v),
          mix(baker.gullZ * sin - baker.gullY * 0.83, -2.14, v),
          119,
        );
        if (baker.visible) {
          ctx.save();
          ctx.translate(baker.hatX, baker.hatZ * sin - baker.hatY * 0.83);
          ctx.rotate(baker.tilt);
          ctx.fillStyle = '#ffe8c7';
          ctx.fillRect(-0.285, -0.25, 0.57, 0.239);
          for (const j of [-1, 0, 1]) oval(j * 0.19, -0.29 + Math.abs(j) * 0.04, 0.216, 0.194, '#fffaf1');
          ctx.restore();
        }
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
        paintLookout(ctx, images.island, g, width, height, a);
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
    loaded,
    get loading() {
      return !ready;
    },
  };
}
