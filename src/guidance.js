import { neighbourHint } from './neighbours.js';
import { distance, sector, nodes, hears, portTarget } from './port.js';

// The compass remains visible. Hide repeated directions on stretches of
// open road, but never hide a timed cue or a nearby interaction.
export function guidance() {
  let stopped = 0;
  let previous;
  return (g) => {
    if (g.port.flight.phase !== 'rest') return g.message;
    if (g.dog.z < -20 || (g.dog.z < -13.4 && Math.abs(g.dog.x - 27.5) < 1.1)) return g.message;
    if (previous !== g || g.dog.speed > 0.18) stopped = g.time;
    previous = g;
    if (
      g.time - stopped > 1.16 ||
      g.hintTime > 0 ||
      g.card ||
      g.timer !== null ||
      neighbourHint(g) ||
      (g.age < 1.7 && g.phase !== 'port')
    )
      return g.message;
    const d = g.dog;
    switch (g.phase) {
      case 'port': {
        const node = nodes[sector(d)];
        if (
          g.port.toast > 0 ||
          hears(g, portTarget(g)) ||
          (node.job != null && !g.port.finished[node.job] && distance(d, node) < 6.78)
        )
          return g.message;
        return '';
      }
      case 'walk':
      case 'call':
        if (g.canCallBaker || d.z < 1.55 || (g.phase === 'call' && g.age < 3.9)) return g.message;
        return '';
      case 'homeward':
        return d.x < -24 || d.z < 0.84 ? g.message : '';
      default:
        return g.message;
    }
  };
}
