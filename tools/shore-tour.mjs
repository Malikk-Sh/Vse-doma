import { spits } from '../src/shore.js';
import { shoreVisit } from '../src/checkpoint.js';
import { terrace, slipway, stairs, causeway, nook } from '../src/living-shore.js';
import { run, wait, bark, crane } from '../tests/port-route.js';
const g = shoreVisit(),
  frames = {},
  roll = [],
  tape = [],
  shots = {};
const tick = g.tick.bind(g),
  call = g.bark.bind(g);
let i = 0,
  voice = false;
const mark = (name) => {
  frames[name] = structuredClone({ ...g, tick: undefined, bark: undefined });
  shots[name] = i / 60;
};
g.bark = () => {
  voice = true;
  call();
};
g.tick = (x = 0, z = 0) => {
  tape.push([x, z, voice]);
  voice = false;
  tick(x, z);
  g.events = [];
  if (process.env.FPS && i % (60 / +process.env.FPS) === 0)
    roll.push(structuredClone({ ...g, tick: undefined, bark: undefined }));
  if (process.env.STEP && i % Number(process.env.STEP) === 0) mark('t' + String(i).padStart(4, '0'));
  i++;
};
const road = (r, a, b) => {
  for (const pt of r.slice(a, b)) run(g, ...pt);
};
if (!process.env.FPS) {
  const visit = shoreVisit();
  for (const [x, z] of slipway.slice(2, 7)) run(visit, x, z);
  frames.prow = structuredClone(visit);
  for (const [x, z] of slipway.slice(7)) run(visit, x, z);
  const lane = spits.find((q) => q.name === 'Смоляной спуск').path;
  const returnTrip = shoreVisit();
  for (const [x, z] of [...slipway.slice(2), ...lane.slice(0, 4)]) run(returnTrip, x, z);
  frames.tar = structuredClone(returnTrip);
  for (const [x, z] of causeway.slice(1)) run(visit, x, z);
  for (const [x, z] of causeway.slice().reverse().slice(1, 5)) run(visit, x, z);
  frames.entry = structuredClone(visit);
}
wait(g, 0.66);
mark('fork');
road(terrace, 2, 4);
mark('climb');
road(terrace, 4, 6);
wait(g, 0.68);
mark('shop');
road(nook, 1);
bark(g, 1, 0.23);
mark('boots');
wait(g, 0.85);
road([...nook].reverse(), 1);
road(terrace, 6, 7);
mark('door');
road(terrace, 7, 8);
wait(g, 0.58);
mark('gate');
wait(g, 0.74);
road(terrace, 8, 10);
mark('ramp');
road(terrace, 10);
mark('yard');
crane(g, true);
mark('cast');
wait(g, 1.42);
mark('wave');
wait(g, 1.8);
const back = [...slipway].reverse();
road(back, 1, 5);
mark('support');
road(back, 5, 6);
mark('empty');
wait(g, 0.75);
road(back, 6, 7);
mark('prowAfter');
road(back, 7, -1);
mark('forkBack');
road(terrace, 2, 8);
wait(g, 0.58);
mark('gateAfter');
road(stairs, 0, 2);
mark('stairs');
road(stairs, 2);
road(slipway, 7);
road(causeway, 1, 4);
mark('shoal');
road(causeway, 4, 6);
mark('bridge');
road(causeway, 6);
mark('birds');
road([...causeway].reverse(), 1, 5);
mark('inlet');
road([...causeway].reverse(), 5);
mark('back');
console.error('Duration', i / 60, shots);
console.log(JSON.stringify({ frames, roll, tape, shots }));
