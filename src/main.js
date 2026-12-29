import { roads, pathBetween, shorePath } from './living-shore.js';
import { northPath, southPath } from './rookery.js';
import { upper, lower, cut, spits, MARKET, eastern } from './shore.js';
import { ticket } from './ticket.js';
import { guidance } from './guidance.js';
import { weather } from './weather.js';
import { Z, route, nodes } from './port.js';
import { locked, startDay } from './story.js';
import { cameraMask, eastCamera } from './direction.js';
import { smooth } from './motion.js';
import { album } from './album.js';
import { Harbour, DT, clamp } from './game.js';
import { graphics } from './graphics.js';
import { initSettings } from './settings.js';
import { shoreVisit, checkpoints, tramVisit, marketVisit, birdVisit } from './checkpoint.js';
import { audioBank } from './sound.js';

const $ = (id) => document.getElementById(id);
const sound = audioBank();
const sky = weather($('weather'));
const entrance = new URLSearchParams(location.search).get('start');
const visit = entrance === 'tram',
  market = entrance === 'market',
  birds = entrance === 'birds';
const shore = entrance === 'shore';
if (shore) {
  $('start').lastChild.textContent = 'На живой берег';
  $('restartPrompt').querySelector('p').textContent =
    'Вернуться к развилке у рыбных рядов? Основная игра сохранится.';
  $('confirmReset').textContent = 'К развилке';
}
const saves = shore
  ? checkpoints(() => window.sessionStorage, null, 'vse-doma/living-shore')
  : birds
    ? checkpoints(() => window.sessionStorage, null, 'vse-doma/first-flight')
    : visit
      ? checkpoints(() => window.sessionStorage, null, 'vse-doma/last-ride')
      : market
        ? checkpoints(() => window.sessionStorage, null, 'vse-doma/shore-visit')
        : checkpoints();
if (birds) {
  $('start').lastChild.textContent = 'На Птичий остров';
  $('restartPrompt').querySelector('p').textContent =
    'Вернуться к птенцам? Сохранение основной игры останется на месте.';
  $('confirmReset').textContent = 'На остров';
}
if (market) {
  $('start').lastChild.textContent = 'На рынок';
  $('restartPrompt').querySelector('p').textContent =
    'Вернуться на рынок? Сохранение основной игры останется на месте.';
  $('confirmReset').textContent = 'На рынок';
}
if (visit) {
  $('start').lastChild.textContent = 'К трамваю';
  $('restartPrompt').querySelector('p').textContent =
    'Начать рейс заново? Сохранение основной игры останется на месте.';
  $('confirmReset').textContent = 'К началу рейса';
}
if (saves.available) $('start').lastChild.textContent = 'Продолжить';
const photos = album();
const guide = guidance();
const view = graphics(bindControls, () => {
  pausedFrame = false;
});
let held;
const keys = new Set();
let game = new Harbour('station'),
  title = true,
  elapsed = 0,
  zoom = 0,
  since = 0;
let pointer = null,
  dx = 0,
  dz = 0,
  lag = 0;
function release() {
  pointer = null;
  dx = dz = 0;
  $('stick').hidden = true;
}
function resetInput() {
  held = null;
  keys.clear();
  release();
}
// Reuse the hand-lettered title. The same accent lifts off the last
// syllable and lands on the first, even with sound disabled.
const mark = $('mark').cloneNode(true);
mark.removeAttribute('id');
mark.removeAttribute('aria-label');
mark.setAttribute('viewBox', '0 -21 342 229');
mark.querySelector('g').setAttribute('transform', 'translate(85 -12)');
$('finalMark').appendChild(mark);
const accent = mark.lastElementChild;
function skipIntro() {
  if (game.phase !== 'wake' || title || settings.open) return;
  resetInput();
  startDay(game);
  document.activeElement?.blur();
}
$('skip').onclick = skipIntro;

const chartX = (x) => (x <= 17 ? (x - MARKET) * 1.47 : 51.45 + (x - 17) * 1.76);
// Compress only the outer beaches so the entire pin fits inside the rim.
const chartZ = (z) => {
  const span = z - Z,
    metres = Math.abs(span);
  return Math.sign(span) * (1.56 * Math.min(17, metres) + 1.045 * Math.max(0, metres - 17));
};
const coords = ([x, z]) => [chartX(x).toFixed(2), chartZ(z).toFixed(2)].join(' ');
const stroke = (lane) => 'M' + lane.map(coords).join('L');
const toNode = (i) => [nodes[i].x, nodes[i].z];
const coasts = [
  lower,
  upper,
  [toNode(5), ...northPath],
  [toNode(5), ...southPath],
  cut,
  [1, 2, 3, 6, 5].map(toNode),
  [1, 6].map(toNode),
  ...roads,
  [
    [27.5, -14.45],
    [27.5, -20.4],
  ],
];
$('portRoads').setAttribute('d', coasts.map(stroke).join(' '));
$('coastline').setAttribute(
  'd',
  [...coasts, ...spits.filter((v) => !v.west).map((v) => v.path)].map(stroke).join(' '),
);
$('crossing').setAttribute('d', stroke([6, 7].map(toNode)));
for (const [i, lamp] of [...$('lights').children].entries()) {
  lamp.setAttribute('cx', chartX(nodes[i + 2].x));
  lamp.setAttribute('cy', chartZ(nodes[i + 2].z));
}
function chart(g) {
  const active = ['port', 'rescue'].includes(g.phase) || (g.phase === 'walk' && eastern(g));
  const el = $('chart');
  if (el.hidden === active) el.hidden = !active;
  if (!active) return;
  const x = g.dog.x,
    z = g.dog.z;
  const high = (z < -20 && x > 10.9) || (z < -16 && Math.abs(x - 27.5) < 1.65);
  $('portMap').style.display = high ? 'none' : '';
  $('lineMap').style.display = high ? '' : 'none';
  if (high) {
    const t = g.port.tram;
    $('carPin').setAttribute('cx', 80 + ((t.x - 27.5) * 55) / 15);
    $('kitchen').setAttribute('fill', t.story === 'safe' ? '#ffcd55' : 'none');
    return;
  }
  const u = chartX(x);
  $('pin').setAttribute('cx', clamp(u, -5, 135));
  $('pin').setAttribute('cy', clamp(chartZ(z), -37, 37));
  const p = g.port,
    lights = $('lights').children;
  const path = route(g);
  const next = p.survey?.job ?? nodes[path.at(-1)].job;
  const line = $('course');
  if (p.waypoint != null) {
    const points = path.flatMap((i, index) => {
      const next = path[index + 1],
        lane = pathBetween(i, next);
      const pts = lane ? (index === 0 ? shorePath(g.dog, i, next) : lane) : [toNode(i)];
      return pts.map(([x, z]) => [chartX(x), chartZ(z)]);
    });
    // Halfway down the hill the nearest marker is already the crane.
    // Carry the course along the remaining curves until arrival.
    if (path[0] === 4 && z < 21.36 && x < 16.6) {
      const road = shorePath(g.dog, 1, 4).map(([a, b]) => [chartX(a), chartZ(b)]);
      points.unshift(...road);
    } else if (path[0] === 4 && x > 16.6 && z > 18 && p.waypoint === 2) {
      points.unshift(...shorePath(g.dog, 5, 4).map(([a, b]) => [chartX(a), chartZ(b)]));
    }
    if (path[0] === 0) {
      points.shift();
      points.unshift(
        ...(z < 0.6 ? upper : lower).filter(([a]) => a > x).map(([a, b]) => [chartX(a), chartZ(b)]),
      );
    }
    points.unshift([u, clamp(chartZ(z), -37, 37)]);
    line.setAttribute('d', 'M' + points.map((pt) => pt.join(' ')).join('L'));
  } else if (line.hasAttribute('d')) line.removeAttribute('d');
  for (const [i, done] of p.finished.entries()) {
    lights[i].setAttribute('fill', done ? '#ffd052' : '#143445');
    lights[i].setAttribute('stroke', done ? '#ffecb3' : i === next ? '#ffbb47' : '#ccbca7');
    lights[i].setAttribute('r', i === next ? 7.2 + Math.sin(g.time * 4) : 5.6);
  }
  const count = p.finished.filter(Boolean).length + ' / 4';
  if ($('count').textContent !== count) $('count').textContent = count;
}
function stage() {
  chart(game);
  const t = game.port.tram;
  const flash = t.story === 'safe' && t.age < 2.66 && game.dog.z < -25;
  const stub = $('stub');
  if (flash === stub.hidden) stub.hidden = !flash;
  if (flash) {
    if (!stub.dataset.printed) {
      stub.getContext('2d').drawImage(ticket(), 0, 0);
      stub.dataset.printed = '1';
    }
    const a = smooth((t.age - 0.08) / 0.51),
      b = smooth((t.age - 1.96) / 0.64);
    stub.style.opacity = String(a - b);
    stub.style.transform =
      'translate(-50%,' +
      (40 * (1 - a) + 14 * b) +
      'px) rotate(' +
      (-22 + 15 * a) +
      'deg) scale(' +
      (1 - 0.37 * b) +
      ')';
  }
  const ending = game.phase === 'win',
    a = game.age;
  const next = ending
    ? a > 4.24
      ? 'won finale'
      : 'running cinema finale'
    : game.phase === 'wake'
      ? 'running cinema opening'
      : locked(game)
        ? 'running cinema'
        : 'running';
  if (document.body.className !== next) {
    if (locked(game)) release();
    document.body.className = next;
  }
  $('cut').style.opacity = String(cameraMask(game));
  $('finalMark').style.opacity = ending ? String(smooth((a - 0.34) / 0.721)) : 0;
  if (ending) {
    const u = smooth((a - 1.42) / 0.847);
    const bounce = Math.sin(Math.PI * u);
    accent.setAttribute(
      'transform',
      'translate(' + -183 * u + ' ' + (-52 * bounce + 4 * Math.sin(u * Math.PI * 4)) + ')',
    );
  }
}
function start(e, fresh = false) {
  if (view.loading) return;
  sound.enable();
  resetInput();
  game =
    (!fresh && title && saves.restore()) ||
    (shore
      ? shoreVisit()
      : birds
        ? birdVisit()
        : visit
          ? tramVisit()
          : market
            ? marketVisit()
            : new Harbour());
  if (fresh) saves.clear();
  game.keyboard = e?.type === 'keydown';
  lag = 0;
  zoom = 1;
  title = false;
  stage();
  $('tip').textContent = '';
  document.activeElement?.blur();
}
for (const id of ['start', 'again']) $(id).onclick = start;
$('stroll').onclick = () => {
  resetInput();
  game.stroll();
  stage();
  document.body.className = 'running';
  document.activeElement?.blur();
};
const settings = initSettings(
  sound,
  () => {
    resetInput();
    view.cancelLoad();
    since = 0;
  },
  (event) => start(event, true),
  () => !view.loading && (title ? saves.available : game.phase !== 'win'),
);
const dragDistance = 8;
const moved = (p, e) => Math.hypot(e.clientX - p.x, e.clientY - p.y) >= dragDistance;
function bindControls(canvas) {
  canvas.oncontextmenu = (e) => e.preventDefault();
  canvas.onpointerdown = (e) => {
    if (settings.open || title || e.button !== 0 || locked(game)) return;
    const touch = e.pointerType === 'touch';
    if (pointer) {
      // Only an established drag can take a second finger. Commit the bark
      // on release so a cancelled touch or a pinch cannot trigger a jump.
      if (!pointer.touch || !touch || pointer.tap || pointer.id === e.pointerId) return;
      if (!pointer.drag) {
        pointer.multi = true;
        return;
      }
      canvas.setPointerCapture(e.pointerId);
      pointer.tap = { id: e.pointerId, x: e.clientX, y: e.clientY };
      return;
    }
    if (!e.isPrimary) return;
    game.keyboard = false;
    canvas.setPointerCapture(e.pointerId);
    pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, touch, drag: false };
    sound.enable();
  };
  canvas.onpointermove = (e) => {
    if (pointer?.tap?.id === e.pointerId) {
      if (moved(pointer.tap, e)) pointer.tap = null;
      return;
    }
    if (pointer?.id !== e.pointerId) return;
    const x = e.clientX - pointer.x,
      z = e.clientY - pointer.y,
      len = Math.hypot(x, z);
    if (!pointer.drag && len < dragDistance) return;
    pointer.drag = true;
    const size = Math.max(32, Math.min(innerHeight, innerWidth) * 0.102, len);
    dx = x / size;
    dz = z / size;
    $('stick').hidden = false;
    $('stick').style.left = pointer.x + 'px';
    $('stick').style.top = pointer.y + 'px';
    $('knob').style.transform = 'translate(' + dx * 29 + 'px,' + dz * 29 + 'px)';
  };
  canvas.onpointerup = (e) => {
    if (pointer?.tap?.id === e.pointerId) {
      if (!moved(pointer.tap, e)) game.bark();
      pointer.tap = null;
      return;
    }
    if (pointer?.id !== e.pointerId) return;
    if (!pointer.drag && !pointer.multi && !moved(pointer, e)) game.bark();
    release();
  };
  canvas.onpointercancel = canvas.onlostpointercapture = (e) => {
    if (pointer?.tap?.id === e.pointerId) pointer.tap = null;
    if (pointer?.id === e.pointerId) release();
  };
}
window.addEventListener('keydown', (e) => {
  if (
    settings.open ||
    e.ctrlKey ||
    e.altKey ||
    e.metaKey ||
    (e.target.tagName === 'BUTTON' && e.code !== 'KeyR')
  )
    return;
  if (
    ![
      'KeyW',
      'KeyS',
      'KeyA',
      'KeyD',
      'ArrowLeft',
      'ArrowRight',
      'ArrowUp',
      'ArrowDown',
      'Space',
      'Enter',
      'KeyR',
    ].includes(e.code)
  )
    return;
  e.preventDefault();
  if (e.repeat) return;
  if (e.code === 'KeyR') return settings.requestRestart();
  if ((title || document.body.classList.contains('won')) && ['Enter', 'Space'].includes(e.code))
    return start(e);
  if (!title) sound.enable();
  if (title) return;
  if (game.phase === 'wake' && ['Enter', 'Space'].includes(e.code)) return skipIntro();
  game.keyboard = true;
  keys.add(e.code);
  if (e.code === 'Space') game.bark();
});
window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
  if (!keys.size) held = null;
});
window.addEventListener('blur', resetInput);
// A rotation invalidates the origin of a drag. A held key cannot re-arm
// movement through a repeat event after rotation, blur or pause.
window.matchMedia('(orientation: portrait)').addEventListener?.('change', resetInput);
window.screen.orientation?.addEventListener?.('change', resetInput);
document.addEventListener('visibilitychange', () => {
  sound.pause(document.hidden || settings.open);
  resetInput();
  since = 0;
});
// Hold a heading through the camera arc. Re-aiming the stick or changing
// keys takes a fresh screen bearing. The fallback stays north-up.
const bearing = () =>
  !view.light &&
  eastern(game) &&
  game.dog.z > 2.9 &&
  game.dog.x < 31.6 &&
  game.dog.x > -4 &&
  ['port', 'walk'].includes(game.phase)
    ? eastCamera(game, innerWidth / innerHeight).yaw
    : 0;
function steer(x, z) {
  if (Math.hypot(x, z) < 0.01) {
    held = null;
    game.tick(0, 0);
    return;
  }
  const angle = Math.atan2(x, z);
  if (!held || Math.cos(held.angle - angle) < 0.987 || held.light !== view.light)
    held = { angle, yaw: bearing(), light: view.light };
  const c = Math.cos(held.yaw),
    s = Math.sin(held.yaw);
  game.tick(c * x + s * z, c * z - s * x);
}
const down = (a, b) => Number(keys.has(a) || keys.has(b));
let pausedFrame = false;
window.addEventListener('resize', () => {
  pausedFrame = false;
});
function frame(now) {
  // Keep the last frame on the compositor under the menu. A rotation
  // still needs one redraw, even while the clock is stopped.
  if (document.hidden || (settings.open && pausedFrame && !view.loading)) {
    since = 0;
    requestAnimationFrame(frame);
    return;
  }
  pausedFrame = settings.open && !view.loading;
  const delta = since && !settings.open && !document.hidden ? clamp((now - since) / 1000, 0, 0.1) : 0;
  since = now;
  elapsed += delta;
  if (!title && !settings.open && !document.hidden) {
    lag += delta;
    zoom = Math.min(1, zoom + delta * 1.25);
    while (lag >= DT) {
      steer(
        dx + down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft'),
        dz + down('KeyS', 'ArrowDown') - down('KeyW', 'ArrowUp'),
      );
      lag -= DT;
    }
    for (const ev of game.events) {
      view.onEvent(ev, game.time);
      sound.event(ev, game);
    }
    saves.update(game);
    sound.update(game);
    game.events.length = 0;
    let message = zoom === 1 ? guide(game) : '';
    if (
      birds &&
      game.phase === 'port' &&
      !game.port.chicks.some((c) => c.found) &&
      game.dog.x > 29 &&
      game.dog.z > 14
    ) {
      if (message.startsWith('Подбеги к птенцу'))
        message = game.keyboard ? 'Стрелками подбеги к птенцу' : 'Веди пальцем к птенцу';
      if (message.startsWith('Гавкни у птенца'))
        message = game.keyboard ? 'Пробел — позови птенца' : 'Коснись экрана — позови птенца';
    }
    if (visit && game.phase === 'port' && game.port.tram.story === 'waiting' && game.port.tram.stop === 1) {
      if (message === 'К трамваю  ↑')
        message = game.keyboard ? 'Стрелкой вверх — к трамваю' : 'Веди пальцем вверх к трамваю';
      if (message.includes('Гавкни'))
        message = message.replace('Гавкни', game.keyboard ? 'Пробел' : 'Коснись экрана');
    }
    if (game.dog.z > 2.9 && game.dog.x < 31.5 && eastern(game)) {
      const symbols = '→↘↓↙←↖↑↗';
      message = message.replace(
        /[→↘↓↙←↖↑↗]/gu,
        (a) => symbols[(symbols.indexOf(a) + 8 + Math.round((bearing() * 4) / Math.PI)) % 8],
      );
    }
    if ($('tip').textContent !== message) $('tip').textContent = message;
    stage();
  }
  photos.update(game, title);
  view.render(game, title, elapsed, zoom * zoom * (3 - 2 * zoom), photos.print, delta);
  sky(game, elapsed, title);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
