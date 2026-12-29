// Retain the Stage 11 CLI for comparison. Stage 12 follows the actual bends by the yard.
// node tools/route-11.mjs [--stories] [--ridge] [--tram] [--flight]. Simulation time only, including explicit waits.
import { firstFlight } from '../tests/first-flight-route.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Harbour, DT } from '../src/game.js';
import { locked } from '../src/story.js';
import { trumpets } from '../src/lookout.js';
import { Z, nodes, route } from '../src/port.js';
import { cloth, lower, upper } from '../src/shore.js';
import { travel, run, wait, bark, lastRide, mill, bells, crane, birds, cape } from '../tests/port-route.js';

const tram = process.argv.includes('--tram');
const ridge = process.argv.includes('--ridge');
const stories = process.argv.includes('--stories');
const g = new Harbour();
const inputs = [],
  tape = [],
  knocks = [],
  phases = {};
let tap = false;
const tick = g.tick.bind(g);
g.tick = (x = 0, z = 0) => {
  const phase = g.phase;
  const stats = (phases[phase] ??= { ticks: 0, locked: 0, takeover: 0, inputs: 0 });
  ++stats.ticks;
  if (locked(g)) ++stats.locked;
  if (locked(g) || g.trail || (phase === 'bath' && g.houses[2].mode === 'cross')) ++stats.takeover;
  tape.push([x, z, tap]);
  tap = false;
  tick(x, z);
  for (const e of g.events) if (e.type === 'knock') knocks.push({ phase, time: g.time });
  g.events.length = 0;
};
let activity = '';
const input = g.bark.bind(g);
g.bark = () => {
  tap = true;
  inputs.push({
    at: g.time,
    phase: g.phase,
    activity: g.phase === 'port' ? activity : g.phase,
  });
  const last = inputs.at(-1);
  last.x = +g.dog.x.toFixed(2);
  last.z = +g.dog.z.toFixed(2);
  if (g.phase === 'port' && ['ready', 'corner'].includes(g.port.yard.stage) && activity === nodes[4].name)
    last.activity = 'Сторожка';
  if (phases[g.phase]) ++phases[g.phase].inputs;
  input();
};
function until(g, phase, max = 15) {
  for (let i = 0; i < max / DT && g.phase !== phase; i++) g.tick();
  assert.equal(g.phase, phase);
}
// Площадь и первые два дома

until(g, 'call');
wait(g, 0.35);
run(g, -13.8, Z);
if (stories) {
  run(g, -13.8, 0.74);
  bark(g);
  run(g, -13.8, Z);
  wait(g, 4);
  assert.equal(!!g.photo, true);
  if (g.card) bark(g);
}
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
for (const [x, z] of (ridge ? upper : lower).slice(1)) run(g, x, z);
// The scenic run listens to both banks, then chooses the descent from
// the mill. Visit the watch house before the birds and bells.
const order = ridge ? [2, 1, 4, 5, 6, 3, 6] : [2, 3, 6, 5, 4, 1, 6];
for (const i of order) {
  const n = nodes[i];
  activity = n.name;
  travel(g, i, ridge);

  if (i === 2) {
    mill(g);
    if (tram) {
      activity = 'Последний рейс';
      lastRide(g);
      travel(g, i, ridge);
    }
    if (ridge) {
      activity = 'Рупоры';
      for (const horn of [...trumpets].reverse()) {
        run(g, horn.x, n.z);
        bark(g, 1, 1.52);
        assert.equal(g.port.survey.job, horn.job);
      }
      bark(g);
      assert.deepEqual(route(g), [2, 1, 4]);
      travel(g, i, ridge);
    }
  }
  if (i === 3) bells(g);
  if (i === 5) birds(g);
  if (i === 5 && process.argv.includes('--flight')) firstFlight(g);
  if (i === 4) crane(g);
  if (i === 1 && stories && !ridge) break;
}
// Переправа и баня
if (stories) {
  if (ridge) run(g, 17, Z);
  activity = 'Красный парус';
  run(g, 22, Z);
  wait(g, 0.57);
  run(g, cloth.x, Z);
  run(g, cloth.x, cloth.z + 0.207);
  bark(g);
  assert.equal(g.folk.letter, 2);
  wait(g, 0.22);
  run(g, cloth.x, Z);
  run(g, 22, Z);
  wait(g, 2.68);
  assert.equal(g.folk.letter, 5);
}
activity = 'Паром';
run(g, 42.4, Z);
bark(g);
until(g, 'rescue');
cape(g);
until(g, 'bath');
run(g, 0, Z);
bark(g, 2, 0.19);

until(g, 'lookout');
// Возвращение к станции

until(g, 'homeward');
if (stories) {
  run(g, 5.24, 0.75);
  bark(g);
  run(g, 5.24, Z);
  for (const x of [-9.55, -23.17]) {
    run(g, x, Z);
    wait(g, 0.5);
    bark(g, 1, 0.72);
  }
} else run(g, -13.8, Z);
run(g, -27, Z);
if (stories) {
  wait(g, 0.36);
  assert.equal(g.folk.cat, 4);
}
bark(g);
until(g, 'threshold');
wait(g, 0.46);
for (let i = 0; i < 90; i++) g.tick(0, -1);
until(g, 'voyage');

until(g, 'win');
assert.equal(g.phase, 'win');

const byType = (names) => inputs.filter((v) => names.includes(v.activity));
const direct = byType(['herd', 'Сторожка', 'rescue', 'bath']);
const mechanisms = byType(['Ветряная коса', 'Три колокола']);
const round = (t) => +t.toFixed(3);
const seconds = Object.values(phases).reduce((s, v) => s + v.locked, 0) * DT;
const report = {
  version: JSON.parse(readFileSync(new URL('../package.json', import.meta.url))).version,
  stories,
  ridge,
  tram,
  feather: g.port.flight.won,
  gaps: direct.slice(1).map((cmd, i) => round(cmd.at - direct[i].at)),
  takeoverSeconds: round(Object.values(phases).reduce((s, v) => s + v.takeover, 0) * DT),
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
console.log(process.argv.includes('--tape') ? JSON.stringify(tape) : JSON.stringify(report, null, 2));
