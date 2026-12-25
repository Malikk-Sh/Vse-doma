import { seaWeather } from './neighbours.js';
import { smooth } from './motion.js';

export function flood(g) {
  if (g.phase === 'lookout') return smooth((g.age - 0.71) / 3.1);
  return ['back', 'homeward', 'reply', 'threshold', 'board', 'voyage'].includes(g.phase) ? 1 : 0;
}

// A single transparent layer is shared with the fallback renderer. The
// raindrops are projected in two sheets at different apparent distances.
export function weather(canvas) {
  const ctx = canvas.getContext('2d');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mod = (x) => x - Math.floor(x);
  let active = false;
  return function paint(g, t, title) {
    const wet = title ? 0 : seaWeather(g);
    const back = g.phase === 'voyage' && g.age > 3.1;
    const dark = g.phase === 'win';
    const lights = back || dark || title;
    if (!wet && !lights) {
      if (active) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        active = false;
      }
      return;
    }
    active = true;
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    ctx.clearRect(0, 0, w, h);
    const strength = smooth((wet - 0.16) / 0.69);
    if (wet > 0.01) {
      const layer = ctx.createLinearGradient(0, 0, 0, h);
      layer.addColorStop(0, 'rgba(28,48,92,' + wet * 0.38 + ')');
      layer.addColorStop(0.58, 'rgba(38,60,106,' + wet * 0.09 + ')');
      layer.addColorStop(1, 'rgba(16,46,87,' + wet * 0.29 + ')');
      ctx.fillStyle = layer;
      ctx.fillRect(0, 0, w, h);
      if (strength > 0) {
        for (let j = 0; j < 2; j++) {
          const count = Math.floor((j === 0 ? 138 : 55) * strength * (reduced.matches ? 0.24 : 1));
          ctx.strokeStyle = j ? '#e1faff66' : '#bde7ff52';
          ctx.lineWidth = j ? 1.18 : 0.82;
          ctx.beginPath();
          for (let i = 0; i < count; i++) {
            const speed = 0.916 + j * 0.57 + mod(5.683 * i) * 0.729;
            const y = mod(t * speed + i * 0.7931 + j * 0.31) * (h + 55) - 28;
            const gust = 7 + 3.46 * Math.sin(t * 1.72);
            const x = mod(i * 1.61803 - 0.147 * t + 0.218 * j - (y * gust * 0.018) / w) * (w + 36) - 18;
            const drop = (5 + mod(i * 6.28) * 6 + 10 * j) * Math.min(1.47, 0.36 + h / 675);
            ctx.moveTo(x, y);
            ctx.lineTo(x - drop * gust * 0.04, y + drop);
          }
          ctx.stroke();
        }
      }
    }
    if (lights && !reduced.matches) {
      // Lantern reflections after the squall, motes by the stove inside.
      const n = back ? 37 : 16;
      ctx.fillStyle = dark ? '#ffcd72' : '#ffe6ac';
      for (let i = 0; i < n; i++) {
        const u = mod(t * (0.058 + mod(i * 4.12) * 0.054) + i * 0.613);
        const x = w * mod(i * 0.7461 + 0.049 * Math.sin(i + t * 0.68) + u * (back ? 0.142 : -0.026));
        const y = h * (0.91 - u * (back ? 0.86 : 0.811));
        ctx.globalAlpha = Math.sin(u * Math.PI) ** 2 * (back ? 0.756 : 0.426);
        ctx.beginPath();
        ctx.arc(x, y, 0.727 + mod(i * 0.329) * (back ? 2.16 : 1.027), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  };
}
