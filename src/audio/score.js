import { media } from '../media.js';
import { smooth } from '../motion.js';
import { doorPose, knocks } from '../story.js';
import { bridges } from '../town.js';

// Leave headroom before the first impact, right through the space between
// knocks. The other two pairs are triggered by approaching a building.
export function pairInProgress(g) {
  const pair = knocks[g.phase];
  return pair && g.age >= pair[0] - 0.18 && g.age < pair[1] + 0.33;
}

export function score(g) {
  // Prepare the next take at the lighthouse, well before the dog gets home.
  if (['lookout', 'back', 'homeward', 'reply', 'threshold', 'board', 'voyage', 'win'].includes(g.phase)) {
    return { name: 'aria', level: doorPose(g).lit > 0 ? 0.87 : 0 };
  }
  let level = 0;
  if (g.phase === 'call') {
    // Let the player carry a little music through the courtyard. It
    // recedes again at the market bridge, before the bakery's two knocks.
    const crossing = ({ left, right }) => smooth((g.dog.x - left) / (right - left));
    level = 0.32 * crossing(bridges[0]) * (1 - crossing(bridges[1]));
  }
  if (g.phase === 'signal') level = 0.12;
  if (['herd', 'walk', 'sail', 'rescue', 'arrival', 'bath'].includes(g.phase)) level = 0.61;
  if (g.phase === 'port') {
    // The same phrase grows by 3 dB over four lights, in any order.
    // Leave the first moment to the local answer and the ferry horn.
    const lights = g.port.finished.filter(Boolean).length;
    level = 0.43 + 0.045 * lights;
    if (g.port.selected >= 0 && g.time - g.port.stamp < 0.72) level *= 0.58;
  }
  if (g.dog.z < -21 && g.port.tram) {
    const t = g.port.tram;
    const quiet = t.watch.start !== null && g.time - t.watch.start < 1.17;
    level *=
      quiet || t.story === 'homebound' ? 0.14 : t.dest !== null ? 0.48 : t.story === 'tea' ? 0.85 : 0.67;
  }
  if (g.trail || g.phase === 'sailhome') level = 0;
  if (g.card || g.timer != null || g.port.listening || g.port.survey) level *= 0.14;
  else if (g.port.waypoint == null && g.port.inTower && (!g.port.finished[1] || g.port.encore)) level *= 0.37;
  return { name: 'port', level };
}

export function fade(context, channel, value, attack = 0.27, release = 0.13) {
  const old = channel.target;
  if (Math.abs(old - value) < 0.001) return;
  channel.target = value;
  channel.level.gain.setTargetAtTime(value, context.currentTime, value > old ? attack : release);
}

// One decoded take at a time, one voice. Unlike a streaming element, a
// buffer starts at the same sample on touch and keyboard, never needs a
// second autoplay permission and freezes with AudioContext.suspend().
export function piano(context, output, request) {
  const level = context.createGain();
  level.gain.value = 0;
  level.connect(output);
  const channel = { level, target: 0 };
  let take;

  function reset() {
    take?.voice?.stop();
    take = null;
    // A previous fade must not resurface after a restart.
    level.gain.cancelScheduledValues(context.currentTime);
    level.gain.setValueAtTime(0, context.currentTime);
    channel.target = 0;
  }
  async function prepare(track) {
    try {
      const response = await request(media(track.name + '.mp3'));
      if (!response.ok || track !== take) return;
      const bytes = await response.arrayBuffer();
      if (track === take) track.buffer = await context.decodeAudioData(bytes);
    } catch {
      // A broken recording leaves the rest of the mix intact. Never retry
      // on every frame. A fresh game will try loading it again.
    }
  }
  function update(cue, enabled) {
    if (take && take.name !== cue.name) reset();
    if (!take && enabled) {
      take = { name: cue.name };
      prepare(take);
    }
    if (!take?.buffer) return;
    if (!take.voice && enabled && cue.level) {
      const voice = context.createBufferSource();
      voice.buffer = take.buffer;
      voice.loop = cue.name === 'port';
      voice.connect(level);
      // The Aria file has 1.19 seconds of room tone before the first note.
      // Keep 130 ms of that breath so the attack follows the lamp.
      voice.start(context.currentTime, voice.loop ? 0 : 1.06);
      take.voice = voice; // Keep the ended Aria as a latch until a new game.
    }
    if (take.voice) fade(context, channel, cue.level, channel.target ? 0.33 : 0.042);
  }
  return { update, reset };
}
