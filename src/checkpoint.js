import { stops, floats } from './neighbours.js';
import { Harbour } from './game.js';
import { highWater } from './story.js';
import { Z, nodes, turns, nest } from './port.js';

// Store milestones, never live objects, timers, user input or pixels.
// A reload within this tab resumes on solid ground, outside the cutscene.
const key = 'vse-doma/port-1';
const stages = ['port', 'rescue', 'bath', 'homeward'];
function read(raw) {
  if (!raw) return null;
  const v = JSON.parse(raw);
  if (
    !stages.includes(v?.phase) ||
    !Array.isArray(v.lights) ||
    v.lights.length !== 4 ||
    !v.lights.every((a) => typeof a === 'boolean') ||
    (v.phase !== 'port' && !v.lights.every(Boolean))
  )
    return null;
  return v;
}
function pose(data) {
  if (
    !data ||
    ![data.x, data.z, data.time].every(Number.isFinite) ||
    Math.abs(data.x) > 4 ||
    Math.abs(data.z) > 6 ||
    !Number.isInteger(data.direction) ||
    data.direction < 0 ||
    data.direction > 7 ||
    ![0, 1, 2].includes(data.gait)
  )
    return null;
  const { x, z, time, direction, gait, bark, seagull } = data;
  return { x, z, time, direction, gait, bark: !!bark, seagull: !!seagull };
}
function load(v) {
  const g = new Harbour('quay'),
    p = g.port;
  g.enter(v.phase);
  g.age = 2;
  g.time = 8;
  g.photo = pose(v.photo);
  p.finished = [...v.lights];
  if (p.finished[0]) {
    p.live = 4;
    p.rot = [...turns];
    p.millStart = 0;
  }
  if (p.finished[1]) p.round = 3;
  if (p.finished[2]) {
    p.craneStart = 0;
    for (const b of p.crates) b.done = true;
  }
  if (p.finished[3])
    p.chicks.forEach((b, i) =>
      Object.assign(b, { found: true, follow: i + 1, x: nest.x + 1.64 * (i - 1), z: nest.z + 0.64 }),
    );
  const site = nodes.find((n) => n.job === v.last && p.finished[n.job]);
  const dock = g.phase === 'rescue';
  const inPort = g.phase === 'port';
  Object.assign(g.dog, {
    x: dock ? 57.5 : inPort ? (site?.x ?? 1.5) : g.phase === 'bath' ? 1.42 : 0,
    z: inPort ? (site?.z ?? Z) : Z,
    yaw: inPort || dock ? 1.57 : -1.57,
  });
  for (const [i, h] of g.houses.entries()) Object.assign(h, { mode: 'safe', x: i ? -0.7 : -2.95, z: -10.65 });
  if (!dock && !inPort) {
    g.bringBath();
    const h = g.houses[2];
    if (v.phase === 'bath') Object.assign(h, { mode: 'idle', z: 0.4 });
    else Object.assign(h, { mode: 'safe', x: 1.48, z: -10.65 });
    g.enter(v.phase);
  }

  const f = g.folk;
  if (Number.isInteger(v.letter) && v.letter >= 0 && v.letter <= 5) f.letter = v.letter;
  if (f.letter === 5) f.delivered = 0;
  if (inPort && v.onPier && f.letter > 0 && f.letter < 5)
    Object.assign(g.dog, { x: floats[f.letter - 1], z: Z });
  if (g.phase === 'homeward' && Number.isInteger(v.cat) && v.cat >= 1 && v.cat <= 4) {
    f.cat = v.cat;
    Object.assign(f.kit, { x: stops[Math.min(2, f.cat - 1)], z: 2.41 });
    g.dog.x = [0, -4.57, -9.41, -23.32, -25.99][v.cat];
  }
  g.water = highWater(g);
  return g;
}

export function checkpoints(storage = () => window.sessionStorage) {
  let saved = null,
    previous;
  try {
    saved = read(storage().getItem(key));
  } catch {
    /* Session storage can be disabled. */
  }
  function clear() {
    saved = null;
    previous = null;
    try {
      storage().removeItem(key);
    } catch {}
  }
  return {
    get available() {
      return !!saved;
    },
    restore: () => (saved ? load(saved) : null),
    clear,
    update(g) {
      if (g.phase === 'win' && saved) return clear();
      if (!stages.includes(g.phase)) return;
      const id = g.phase + g.port.finished.filter(Boolean).length + ':' + g.folk.letter + ':' + g.folk.cat;
      if (previous === id) return;
      previous = id;
      saved = {
        phase: g.phase,
        lights: [...g.port.finished],
        letter: g.folk.letter,
        cat: g.folk.cat,
        onPier: g.phase === 'port' && g.dog.x >= 21 && g.dog.x < 34 && Math.abs(g.dog.z - Z) < 2.57,
        last: g.port.selected >= 0 ? g.port.selected : (saved?.last ?? -1),
        photo: g.photo,
      };
      try {
        storage().setItem(key, JSON.stringify(saved));
      } catch {}
    },
  };
}
