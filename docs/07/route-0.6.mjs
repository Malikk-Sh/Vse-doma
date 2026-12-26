/**
 * Все дома́ 0.6.0 (1f02cc2). Контрольное прохождение без побочных историй.
 * Запуск из корня игры, путь к этому файлу может быть любым.
 * node /path/to/route-0.6.mjs
 * Либо из любой папки с путём к корню проекта в качестве аргумента.
 * node route-0.6.mjs /path/to/Vse-doma
 * Использует координаты и приёмы из tests/port.test.js версии 0.6.0.
 * Работает только с чистой игровой симуляцией. Не запускает браузер.
 * Не меняет файлы и сохранения. Для новой версии адаптируйте маршрут.
 */
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
const load = (name) =>
  import(pathToFileURL(resolve(process.argv[2] || '.', 'src', name + '.js')).href);
const { Harbour, DT } = await load('game');
const { locked } = await load('story');
const { Z, nodes } = await load('port');
const g = new Harbour();
const inputs = [],
  knocks = [],
  phases = {};
const tick = g.tick.bind(g);
g.tick = (x = 0, z = 0) => {
  const phase = g.phase;
  const stats = (phases[phase] ??= { ticks: 0, locked: 0, inputs: 0 });
  ++stats.ticks;
  if (locked(g)) ++stats.locked;
  tick(x, z);
  for (const e of g.events) if (e.type === 'knock') knocks.push({ phase, time: g.time });
  g.events.length = 0;
};
let activity = '';
const input = g.bark.bind(g);
g.bark = () => {
  inputs.push({
    at: g.time,
    phase: g.phase,
    activity: g.phase === 'port' ? activity : g.phase,
  });
  ++phases[g.phase].inputs;
  input();
};
const wait = (g, seconds) => {
  for (let i = 0; i < Math.round(seconds / DT); i++) g.tick();
};
function until(g, phase, max = 15) {
  for (let i = 0; i < max / DT && g.phase !== phase; i++) g.tick();
  assert.equal(g.phase, phase);
}
function run(g, x, z) {
  const dog = g.dog;
  for (let i = 0; i < 1700; i++) {
    const dx = x - dog.x,
      dz = z - dog.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.042) return;
    g.tick(dx / dist, dz / dist);
  }
  assert.fail(
    'Blocked on the way to ' + [x, z] + ', dog at ' + [dog.x, dog.z] + ' during ' + g.phase,
  );
}
function bark(g, n = 1, delay = 0.46) {
  for (let i = 0; i < n; i++) {
    g.bark();
    wait(g, delay);
  }
}
function mill(g) {
  run(g, 14, -15.75);
  bark(g, 2);
  assert.equal(g.port.live, 1);
  run(g, 14, -13.1);
  bark(g, 3);
  run(g, 20, -13.1);
  bark(g, 2);
  run(g, 20, -15.75);
  bark(g, 2);
  assert.equal(g.port.finished[0], true);
  run(g, 17, Z - 17);
}
function bells(g) {
  for (const row of [
    [0, 2],
    [1, 0, 2],
    [2, 0, 1, 0],
  ]) {
    wait(g, 6);
    for (const i of row) {
      run(g, [34.1, 38, 41.9][i], -15.31);
      bark(g);
    }
  }
  assert.equal(g.port.finished[1], true);
  run(g, 38, Z - 17);
}
function crane(g) {
  run(g, 17, 16.16);
  for (const side of [-1, 1]) {
    const x = 17 + side * 3;
    run(g, x, 16.16);
    bark(g);
    run(g, x, 18.05);
    bark(g);
    run(g, x + side * 1.49, 18.05);
    run(g, x + side * 1.49, 21.55);
    bark(g);
    run(g, x + side * 1.49, 18.05);
    run(g, 17, 18.05);
    run(g, 17, 16.16);
  }
  assert.equal(g.port.finished[2], true);
  run(g, 17, 19.55);
}
function birds(g) {
  run(g, 34.8, 17.4);
  bark(g);
  run(g, 36.8, 22.29);
  bark(g);
  run(g, 40.5, 22.62);
  bark(g);
  assert.equal(g.port.finished[3], false);
  run(g, 41.44, 18.45);
  assert.equal(g.port.finished[3], true);
  run(g, 38, 19.55);
}

// Площадь и первые два дома

until(g, 'call');
wait(g, 0.35);
run(g, -13.8, Z);
run(g, -3.25, Z);
bark(g);
until(g, 'herd');
wait(g, 0.58);
bark(g, 1, 0.28);
wait(g, 1.43);
run(g, 1.5, Z);
bark(g);
until(g, 'signal');

// Сначала северный путь, затем южный.
until(g, 'port');
run(g, 17, Z);
for (const i of [2, 3, 6, 5, 4, 1, 6]) {
  const n = nodes[i];
  activity = n.name;
  run(g, n.x, n.z);

  if (i === 2) mill(g);
  if (i === 3) bells(g);
  if (i === 5) birds(g);
  if (i === 4) crane(g);
}
// Переправа и баня
activity = 'Паром';
run(g, 42.4, Z);
bark(g);
until(g, 'rescue');
run(g, 61, Z);
run(g, 61, 4.92);
run(g, 65.56, 4.92);
run(g, 65.56, Z);
for (let i = 0; i < 4; i++) {
  run(g, 65.56 - i * 2.2, Z);
  bark(g, 1, 0.79);
}

until(g, 'bath');
run(g, 0, Z);
bark(g, 2, 0.19);

until(g, 'lookout');
// Возвращение к станции

until(g, 'homeward');
run(g, -13.8, Z);
run(g, -27, Z);
bark(g);
until(g, 'threshold');
wait(g, 0.46);
for (let i = 0; i < 90; i++) g.tick(0, -1);
until(g, 'voyage');

until(g, 'win');
assert.equal(g.phase, 'win');

const byType = (names) => inputs.filter((v) => names.includes(v.activity));
const direct = byType(['herd', 'rescue', 'bath']);
const mechanisms = byType(['Ветряная коса', 'Три колокола']);
const round = (t) => +t.toFixed(3);
const seconds = Object.values(phases).reduce((s, v) => s + v.locked, 0) * DT;
const report = {
  baseline: '0.6.0',
  simulationSeconds: round(g.time),
  lockedSeconds: round(seconds),
  barkInputs: inputs.length,
  movingHouses: direct.length,
  millAndBells: mechanisms.length,
  gapKioskToBath: round(byType(['rescue'])[0].at - byType(['herd']).at(-1).at),
  knocksBeforeWin: knocks.map((e) => ({ phase: e.phase, at: round(e.time) })),
  phases: Object.fromEntries(
    Object.entries(phases).map(([k, v]) => [
      k,
      { seconds: round(v.ticks * DT), lockedSeconds: round(v.locked * DT), barks: v.inputs },
    ]),
  ),
  barks: inputs.map((e) => ({ ...e, at: round(e.at) })),
};
console.log(JSON.stringify(report, null, 2));
