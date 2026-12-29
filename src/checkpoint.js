import { sleepSpot, flightMark, restoreDrawing, tip } from './rookery.js';
import { MARKET } from './shore.js';
import { tramMark, restoreTram } from './tram.js';
import { stops } from './neighbours.js';
import { Harbour } from './game.js';
import { highWater } from './story.js';
import { Z, nodes, turns, requiredRounds, patterns, sector } from './port.js';
import { restoreYard, yardMilestone } from './yard.js';

// Store milestones, never live objects, timers, user input or pixels.
// Always resume on solid ground, outside the cutscene.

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
  if (v.phase === 'port' && [2, 3].includes(v.waypoint) && !p.finished[v.waypoint]) p.waypoint = v.waypoint;
  if (p.finished[0]) {
    p.live = turns.length;
    p.rot = [...turns];
    p.millStart = 0;
  }
  if (p.finished[1]) p.round = v.encore === true ? patterns.length : requiredRounds;
  else if (Number.isInteger(v.round) && v.round > 0 && v.round < requiredRounds) p.round = v.round;
  restoreYard(g, v.yard);
  if (p.finished[3])
    p.chicks.forEach((b, i) => Object.assign(b, { found: true, follow: i + 1, ...sleepSpot(i) }));
  const site =
    v.onYard && !p.finished[2] ? nodes[4] : nodes.find((n) => n.job === v.last && p.finished[n.job]);
  const dock = g.phase === 'rescue';
  const inPort = g.phase === 'port';
  Object.assign(g.dog, {
    x: dock ? 57.5 : inPort ? (site?.x ?? MARKET + 1.5) : g.phase === 'bath' ? 1.42 : 0,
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
  const states = ['unseen', 'trapped', 'carried', 'returned'];
  if (states.includes(v.sail)) f.letter = [0, 1, 2, 5][states.indexOf(v.sail)];
  else if (Number.isInteger(v.letter) && v.letter >= 1 && v.letter <= 5) f.letter = v.letter === 5 ? 5 : 1;
  if (f.letter === 5) f.delivered = 0;
  if (f.letter === 2 && !inPort) f.letter = 1;
  f.dropped = !!v.dropped && [1, 2].includes(f.letter);
  if (inPort && (v.onPier || f.letter === 2))
    Object.assign(g.dog, { x: f.dropped ? 38 : f.letter === 2 ? 9.57 : 17, z: Z });
  if (v.covered) f.coverAt = -10;
  if (g.phase === 'homeward' && Number.isInteger(v.cat) && v.cat >= 1 && v.cat <= 4) {
    f.cat = v.cat;
    Object.assign(f.kit, { x: stops[Math.min(2, f.cat - 1)], z: 2.41 });
    g.dog.x = [0, -4.57, -9.41, -23.32, -25.99][v.cat];
  }
  p.flight.won = p.finished[3] && v.feather === true;
  if (inPort && v.birdShore && v.tram?.at == null) {
    Object.assign(
      g.dog,
      v.birdShore === 'bridge'
        ? { x: 31.17, z: 19.55 }
        : v.birdShore === 'point' && p.flight.won
          ? tip
          : { x: nodes[5].x, z: nodes[5].z },
    );
    restoreDrawing(g, v.drawing);
  }
  if (inPort && v.approach && !v.birdShore && !v.onYard && !v.onPier && v.tram?.at == null)
    Object.assign(g.dog, { x: 16.9, z: 6.42, yaw: 0 });
  restoreTram(g, v.tram);
  if (
    inPort &&
    !p.finished[3] &&
    Array.isArray(v.flock) &&
    v.flock.length <= 3 &&
    new Set(v.flock).size === v.flock.length &&
    v.flock.every((i) => [0, 1, 2].includes(i))
  ) {
    v.flock.forEach((i, j) =>
      Object.assign(p.chicks[i], { found: true, follow: j + 1, x: g.dog.x, z: g.dog.z + 0.32 * (j + 1) }),
    );
  }
  g.water = highWater(g);
  return g;
}

// A shareable visit uses its own tab-only slot, including on reset.
// Ordinary and legacy saves must never be read, migrated or cleared here.
export function marketVisit() {
  const g = load({ phase: 'port', lights: [false, false, false, false], last: -1 });
  g.age = 0;
  g.dog.x = MARKET;
  return g;
}
export function shoreVisit() {
  const g = load({
    phase: 'port',
    lights: [true, true, false, false],
    last: 1,
    sail: 'returned',
    waypoint: 2,
  });
  Object.assign(g.dog, { x: 16.9, z: 6.42, yaw: 0 });
  return g;
}
export function birdVisit() {
  const g = load({ phase: 'port', lights: [true, true, true, false], last: 2 });
  Object.assign(g.dog, { x: 31.17, z: 19.55, yaw: 1.57 });
  return g;
}
export function tramVisit() {
  const g = load({ phase: 'port', lights: [true, false, false, false], last: 0 });
  Object.assign(g.dog, { x: 27.5, z: -14.45, yaw: Math.PI });
  Object.assign(g.port, { selected: 0, stamp: 0, departure: 1 });
  return g;
}
export function checkpoints(
  storage = () => window.localStorage,
  session = () => window.sessionStorage,
  key = 'vse-doma/port-1',
) {
  // Accessing the storage object itself can throw, as can individual writes.
  function fetchSave(storage) {
    try {
      return read(storage().getItem(key));
    } catch {
      return null;
    }
  }
  function writeSave(storage, value) {
    try {
      storage().setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }
  function removeSave(storage) {
    if (!storage) return;
    try {
      storage().removeItem(key);
    } catch {}
  }
  const savedAt = (v) => (Number.isSafeInteger(v?.savedAt) ? v.savedAt : 0);

  let saved = fetchSave(storage),
    previous;
  const tab = session && fetchSave(session);
  // An old untimed tab must not roll back a later game. A newer session
  // checkpoint may be the only copy after a failed localStorage write.
  if (tab && (!saved || savedAt(tab) > savedAt(saved))) {
    saved = tab;
    if (writeSave(storage, saved)) removeSave(session);
  } else if (tab) {
    removeSave(session);
  }
  function clear() {
    saved = null;
    previous = null;
    removeSave(storage);
    removeSave(session);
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
      const yard = yardMilestone(g.port);
      const tram = tramMark(g);
      const f = g.port.flight;
      const birdShore =
        g.phase === 'port' && sector(g.dog) === 5 && g.dog.x >= 30.9 && g.dog.z > 14.4
          ? g.dog.x < 32
            ? 'bridge'
            : f.won && g.dog.x > 49
              ? 'point'
              : 'nest'
          : null;
      const flock = g.port.finished[3]
        ? []
        : g.port.chicks
            .map((_, i) => i)
            .filter((i) => g.port.chicks[i].found)
            .sort((a, b) => g.port.chicks[a].follow - g.port.chicks[b].follow);
      const approach = g.phase === 'port' && g.dog.x < 23 && g.dog.z > 5.85 && g.dog.z < 18;
      const id = [
        approach,
        sector(g.dog),
        f.phase,
        f.won,
        birdShore,
        flock.join(''),
        Math.floor(f.path.length / 4),
        f.phase === 'drawing' && (g.dog.speed < 0.22 || Math.hypot(g.dog.x - tip.x, g.dog.z - tip.z) < 1.53)
          ? [Math.round(g.dog.x * 3), Math.round(g.dog.z * 3)]
          : null,
        f.phase === 'drawing' && Math.hypot(g.dog.x - tip.x, g.dog.z - tip.z) < 1.53,
        tram?.story,
        tram?.at,
        tram?.seen,
        g.phase,
        g.port.finished.filter(Boolean).length,
        g.folk.letter,
        g.folk.dropped,
        g.folk.coverAt != null,
        g.folk.cat,
        yard,
        g.port.round,
        g.port.waypoint,
      ].join(':');
      if (previous === id) return;
      previous = id;
      saved = {
        version: 2,
        approach,
        flock,
        birdShore,
        feather: f.won,
        drawing: flightMark(g),
        savedAt: Math.max(Date.now(), savedAt(saved) + 1),
        phase: g.phase,
        lights: [...g.port.finished],
        waypoint: g.port.waypoint,
        tram,
        yard,
        onYard: g.phase === 'port' && sector(g.dog) === 4,
        round: g.port.round,
        encore: g.port.round === patterns.length,
        sail: ['unseen', 'trapped', 'carried', null, null, 'returned'][g.folk.letter],
        dropped: g.folk.dropped,
        covered: g.folk.coverAt != null,
        cat: g.folk.cat,
        onPier: g.phase === 'port' && g.dog.x >= 21 && g.dog.x < 34 && Math.abs(g.dog.z - Z) < 2.57,
        last: g.port.selected >= 0 ? g.port.selected : (saved?.last ?? -1),
        photo: g.photo,
      };
      if (writeSave(storage, saved)) removeSave(session);
      else if (session) writeSave(session, saved);
    },
  };
}
