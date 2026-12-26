import { smooth } from './motion.js';

// A resident may be called even before the first knock. Only the step
// moves until both knocks have sounded and the resident is through the door.
export const KNOCKS = [0.18, 0.61];
export const waiting = (home = false) => ({
  start: home ? -3 : null,
  shut: home ? -2 : null,
});

export function tickWaiting(g, watch, at, nearby, returned, dt) {
  if (watch.shut !== null) return;
  if (returned) watch.returned = true;
  if (watch.start === null) {
    if (!nearby && !returned) return;
    watch.start = g.time;
    g.emit('listen', at);
  }
  const elapsed = g.time - watch.start;
  for (const k of KNOCKS) if (elapsed + 1e-8 >= k && elapsed - dt + 1e-8 < k) g.emit('knock', at);
  if (elapsed >= KNOCKS[1] + 0.15 && watch.returned) {
    watch.shut = g.time;
    g.emit('latch', at);
  }
}

export function waitingPose(watch, time) {
  const age = watch.start === null ? -1 : time - watch.start;
  const closed = watch.shut !== null;
  const since = closed ? time - watch.shut : -1;
  let knock = 0,
    ripple = 0;
  for (const k of KNOCKS) {
    const t = age - k;
    // The tread lifts slowly, then snaps down. The pulse follows the impact.
    if (t < 0) knock += smooth((t + 0.18) / 0.12) * smooth(-t / 0.06);
    else if (t < 0.34) ripple = t / 0.34;
  }
  return {
    knock,
    ripple,
    turn: smooth((age - KNOCKS[1]) / 0.22),
    closed,
    lit: smooth((since - 0.1) / 0.09),
    toe: smooth((since - 0.23) / 0.17),
    lift: smooth((since - 0.39) / 0.27),
    ready: since + 1e-8 >= 0.72,
  };
}
