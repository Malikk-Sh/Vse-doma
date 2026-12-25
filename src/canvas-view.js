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
  const portrait = () => canvas.clientWidth < canvas.clientHeight;
  const order = portrait() ? ['portrait', 'cover'] : ['cover', 'portrait'];
  function load(name) {
    return new Promise((resolve, reject) => {
      const img = (images[name] = new Image());
      img.onload = resolve;
      img.onerror = reject;
      img.src = './' + name + '.webp';
    });
  }
  Promise.all([order[0], 'quay', 'actors', 'island', order[1]].map(load))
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
  function render(g, title, t, zoom) {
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
    const fit = (img, scale, opacity = 1) => {
      const dx = img.width * scale,
        dy = img.height * scale;
      ctx.globalAlpha = opacity;
      ctx.drawImage(img, (width - dx) / 2, (height - dy) / 2, dx, dy);
      ctx.globalAlpha = 1;
    };
    if (!title) {
      const bath = ['arrival', 'bath', 'win'].includes(g.phase);
      const scale = Math.min(width / 13.47, height / (bath ? 9.55 : 8.69));
      ctx.save();
      ctx.translate(width / 2, height / 2 + scale * ((bath ? 0.755 : 0.445) * sin + 0.258 * cos));
      ctx.scale(scale, scale);
      ctx.drawImage(images.quay, -15, -18, 30, 36);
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
      const actors = [...g.houses, dog];
      const calling = g.phase === 'call' || g.phase === 'return';
      if (calling) actors.push(g.baker);
      for (const actor of actors.sort((a, b) => a.z - b.z)) {
        const { x, z } = actor,
          y = z * sin;
        if (actor === dog) {
          const direction = ((Math.round((actor.yaw * 8) / full) % 8) + 8) % 8;
          const frame = g.time - g.lastBark < 0.3 ? 3 : actor.speed > 0.12 ? stepFrame(actor.gait) : 0;
          draw(direction * 160, 864 + frame * 160, 160, 160, x, y, 119);
        } else if (actor === g.baker) {
          draw((Math.floor(t * 6) % 2) * 160, 1504, 160, 160, x, y, 119);
        } else {
          const index = g.houses.indexOf(actor),
            mode = actor.mode;
          const walking = ['step', 'approach', 'cross', 'arrival'].includes(mode);
          let frame = walking ? stepFrame(actor.gait) : 0;
          if (mode === 'waiting') frame = 3;
          if (mode === 'bump' && actor.age > 0.52 && actor.age < 1.38) frame = 4;
          if (index === 2 && ['approach', 'cross', 'safe'].includes(mode)) frame = 4;
          const behind = z > dog.z && z - dog.z < 3.03 && Math.abs(x - dog.x) < (index === 1 ? 1.14 : 1.41);
          oval(x - 0.36, y - 0.05, index === 1 ? 0.92 : 1.21, 0.39, '#1c203440');
          ctx.save();
          if (behind) ctx.globalAlpha = 0.4;
          ctx.translate(x, y - cos * actor.height);
          ctx.scale(1 + actor.squash * 0.35, 1 - actor.squash);
          draw(frame * 256, index * 288, 256, 288, 0, 0, 228);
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
      if (g.phase === 'win') {
        const a = clamp((g.age - 0.18) / 1.28, 0, 1);
        const ratio = Math.max(
          width / images.island.width,
          Math.min(height / images.island.height, width / 960),
        );
        if (height > images.island.height * ratio) {
          ctx.globalAlpha = a;
          const backdrop = ctx.createLinearGradient(0, 0, 0, height);
          backdrop.addColorStop(0, '#d58a70');
          backdrop.addColorStop(1, '#122e42');
          ctx.fillStyle = backdrop;
          ctx.fillRect(0, 0, width, height);
        }
        fit(images.island, ratio, a);
      }
    }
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
