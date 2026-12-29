// «Все дома» 0.11.0 · stage-11-birds · e6e8434
// Запуск из корня репозитория после установки зависимостей
// node --test ./Stage11-review.test.mjs
// По умолчанию тесты не меняют файлы игры. Сохранения живут только в памяти.
// На исходной ветке ожидаются один успешный тест и пять сбоев.
// Допуски камеры — предложение для плавного движения без монтажной склейки.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const fromRepo = (file) => import(pathToFileURL(resolve(file)).href);
const { Harbour } = await fromRepo('src/game.js');
const { eastCamera } = await fromRepo('src/direction.js');
const { checkpoints, birdVisit } = await fromRepo('src/checkpoint.js');
const { northPath, southPath } = await fromRepo('src/rookery.js');
const { birds, bark, run, wait } = await fromRepo('tests/port-route.js');

function visit() {
  const g = birdVisit();
  const data = new Map();
  const store = {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, v),
    removeItem: (k) => data.delete(k),
  };
  const make = () => checkpoints(() => store, null);
  const saves = make();
  const step = g.tick.bind(g);
  g.tick = (...args) => {
    step(...args);
    saves.update(g);
    g.events.length = 0;
  };
  return { g, resume: () => make().restore() };
}
function lesson() {
  const game = visit();
  const { g } = game;
  birds(g);
  wait(g, 1.1);
  run(g, 41.3, 18.55);
  bark(g);
  assert.equal(g.port.flight.phase, 'drawing');
  return game;
}
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
function checkAtFeather(path) {
  const { g, resume } = lesson();
  for (const [x, z] of path) run(g, x, z);
  wait(g, 1.1);
  assert.equal(g.port.flight.phase, 'drawing');
  assert.match(g.message, /позови малыша/i);
  const restored = resume();
  assert.ok(restored);
  assert.deepEqual(restored.port.finished, g.port.finished);
  assert.equal(
    restored.port.flight.phase,
    'drawing',
    'Игра приняла маршрут до пера, но при загрузке потеряла урок',
  );
  assert.ok(distance(restored.dog, g.dog) < 0.6, 'Ожидалось продолжение у пера');
  bark(restored);
  assert.equal(restored.port.flight.phase, 'soaring');
}

test('Контроль — обычный северный обход сохраняется у пера', () => checkAtFeather(northPath));
test('01 — после обхода гнезда сверху можно продолжить урок у пера', () => {
  // При смене контура берега проверьте, остались ли эти точки проходимыми.
  // Недоступный поворот требует изменения маршрута теста, а не ослабления валидации.
  checkAtFeather([[40.55, 18.55], [40.55, 14.79], [44.03, 14.79], [44.03, 16.75], ...northPath.slice(1)]);
});

test('02 — подсказки для возвращения не ведут в непроходимую часть лагуны', () => {
  const { g } = lesson();
  for (const [x, z] of southPath) run(g, x, z);
  bark(g);
  wait(g, 10.3);
  assert.ok(g.port.flight.won);
  const dir = {
    '↖': [-1, -1],
    '↑': [0, -1],
    '↗': [1, -1],
    '←': [-1, 0],
    '→': [1, 0],
    '↙': [-1, 1],
    '↓': [0, 1],
    '↘': [1, 1],
  };
  let stopped = 0;
  for (let i = 0; i < 360 && g.dog.x > 44.1; i++) {
    const advice = g.message;
    const arrow = advice.match(/[↖↑↗←→↙↓↘]/u)?.[0];
    assert.ok(arrow, 'Нужна читаемая подсказка для возврата к гнезду');
    const before = { ...g.dog };
    g.tick(...dir[arrow]);
    stopped = distance(g.dog, before) < 0.001 ? stopped + 1 : 0;
    assert.ok(
      stopped < 30,
      'Полсекунды на месте при подсказке «' +
        advice +
        '» у (' +
        g.dog.x.toFixed(3) +
        ', ' +
        g.dog.z.toFixed(3) +
        ')',
    );
  }
  assert.ok(g.dog.x <= 44.1, 'За 6 секунд по стрелкам не удалось выйти с мыса');
});

let transitions;
function replay() {
  if (transitions) return transitions;
  const input = JSON.parse(
    execFileSync(process.execPath, ['tools/route-11.mjs', '--stories', '--tram', '--flight', '--tape'], {
      encoding: 'utf8',
      maxBuffer: 16 * 1024 * 1024,
    }),
  );
  const g = new Harbour();
  const result = {};
  let prev;
  for (const [x, z, b] of input) {
    if (b) g.bark();
    g.tick(x, z);
    g.events.length = 0;
    if (g.phase !== 'port') {
      prev = undefined;
      continue;
    }
    const now = {
      dog: { ...g.dog },
      shot: { ...eastCamera(g, 844 / 390) },
      letter: g.folk.letter,
      time: g.time,
    };
    if (prev) {
      if (prev.letter === 2 && now.letter === 5) result.sail = [prev, now];
    }
    prev = now;
  }
  return (transitions = result);
}
function continuous(key) {
  const frames = replay()[key];
  assert.ok(frames, 'Маршрут должен пройти через проверяемое событие');
  const [a, b] = frames;
  const dx = Math.abs(b.shot.x - a.shot.x),
    dh = Math.abs(b.shot.h - a.shot.h);
  const ds = distance(a.dog, b.dog);
  assert.ok(ds < 0.1, 'Тест рассчитан на обычный шаг Буксира');
  assert.ok(
    dx < 0.5 && dh < 0.5,
    'Время ' +
      b.time.toFixed(3) +
      ' с, шаг ' +
      ds.toFixed(3) +
      ' м, скачок центра X ' +
      dx.toFixed(3) +
      ' м, высоты кадра ' +
      dh.toFixed(3) +
      ' м',
  );
}
import { causeway } from '../src/living-shore.js';
test('03 — плавный вход на верфь с востока, остановка и разворот', () => {
  for (const aspect of [844 / 390, 390 / 844, 360 / 812]) {
    const g = birdVisit();
    run(g, 38, 19.55);
    const tick = g.tick.bind(g);
    let count = 0;
    const shots = [eastCamera(g, aspect)];
    g.tick = (...args) => {
      tick(...args);
      const shot = eastCamera(g, aspect);
      for (const axis of ['x', 'z', 'h']) {
        for (const n of [1, 2])
          if (shots.length >= n)
            assert.ok(
              Math.abs(shot[axis] - shots.at(-n)[axis]) < 0.5 * n,
              axis + ' at ' + [g.dog.x, g.dog.z],
            );
      }
      count++;
      shots.push(shot);
    };
    for (const road of [causeway.slice().reverse(), causeway]) {
      const start = count;
      for (const [x, z] of road) {
        run(g, x, z);
        if (x === 24.05) wait(g, 0.47);
      }
      assert.ok(count - start > 330);
      assert.ok(Math.hypot(g.dog.x - road.at(-1)[0], g.dog.z - road.at(-1)[1]) < 0.05);
      wait(g, 0.5);
    }
  }
});
test('04 — плавный переход при передаче паруса Мае', () => continuous('sail'));

test('05 — при перезагрузке прямого старта ?start=birds игрок остаётся у острова', () => {
  const { g, resume } = visit();
  wait(g, 1.5);
  const restored = resume();
  assert.ok(restored);
  assert.deepEqual(restored.port.finished, g.port.finished);
  assert.ok(
    distance(restored.dog, g.dog) < 8,
    'Ожидался мост или остров. Получено (' +
      restored.dog.x.toFixed(2) +
      ', ' +
      restored.dog.z.toFixed(2) +
      ')',
  );
});
