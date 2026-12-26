// Adapt only the supersampling budget, never gameplay speed or DOM scale.
// A sustained slow frame train can cost one quality step. Restoring detail
// needs several seconds of headroom to avoid toggling on a busy quay.
export function resolution() {
  let cap = 2,
    seconds = 0,
    frames = 0,
    spare = 0;
  return function sample(delta) {
    if (!(delta > 0) || delta > 0.12) return cap;
    seconds += delta;
    frames++;
    if (seconds >= 1.4) {
      const rate = frames / seconds;
      spare = rate > 52 ? spare + 1 : 0;
      if (rate < 28) cap = Math.max(1, cap - 0.5);
      if (spare >= 4) {
        cap = Math.min(2, cap + 0.5);
        spare = 0;
      }
      seconds = frames = 0;
    }
    return cap;
  };
}
