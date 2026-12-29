import { boom, beacon } from './living-shore.js';
import { NORTH } from './terrain.js';
import { smooth } from './motion.js';

// Each speaking trumpet is a local bark receiver, not an extension of the
// dog's normal reach. The far end answers but never solves a job remotely.
export const trumpets = [
  { x: 25.52, z: NORTH + 1.76, job: 2 },
  { x: 29.48, z: NORTH + 1.76, job: 3 },
];
export const reveal = 0.29;
export function atTrumpet(g) {
  if (g.phase !== 'port' && g.phase !== 'walk') return;
  const d = g.dog;
  if (d.x < 22.8 || d.x > 32.2 || d.z > NORTH + 1.6) return;
  const at = trumpets[d.x < 27.5 ? 0 : 1];
  const reach = 2.7;
  if (Math.hypot(d.x - at.x, d.z - at.z) <= reach) return { at, reach, view: at.job };
}
export function callAcross(g, job) {
  const p = g.port;
  if (!p.survey) {
    p.survey = { job, age: 0 };
    return;
  }
  if (p.survey.age < reveal) return;
  if (!p.finished[job] && g.phase === 'port') {
    p.waypoint = job;
    p.news = job === 2 ? 'К верфи через мельницу  ←' : 'К гнезду через колокольню  →';
    p.toast = 1.46;
  }
  p.survey = null;
}
export function watchShore(g, x, z, dt) {
  const p = g.port,
    v = p.survey;
  if (!v) return;
  // Never rotate the controls or make a run wait for a camera move.
  if (Math.hypot(x, z) > 0 || !atTrumpet(g)) {
    p.survey = null;
    return;
  }
  v.age += dt;
  if (v.age >= 0.83 && v.age - dt < 0.83)
    g.emit('distant', v.job === 2 ? beacon : { x: 42, z: 16.95 }, {
      job: v.job,
      lit: p.finished[v.job],
    });
}
export function lookoutHint(g) {
  const p = g.port;
  if (p.survey) {
    const { job, age } = p.survey;
    if (age < reveal) return '';
    if (p.finished[job]) return job === 2 ? 'Сторожка подняла флаг' : 'Все трое в гнезде';
    return job === 2 ? 'Ещё один лай — отметить верфь' : 'Ещё один лай — отметить гнездо';
  }
  const horn = atTrumpet(g);
  if (horn) return horn.view === 2 ? 'Позови верфь через рупор' : 'Позови чаек через рупор';
}
export function viewAcross(g) {
  const survey = g.port?.survey;
  return survey && survey.age >= reveal ? survey.job : null;
}
export function replyLight(g, job) {
  const v = g.port.survey;
  if (v?.job !== job) return 0;
  const a = v.age - 0.77;
  return smooth(a / 0.15) * (1 - smooth((a - 0.68) / 0.63)) * (0.71 + 0.29 * Math.cos(a * 11));
}
