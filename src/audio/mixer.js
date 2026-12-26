import { media } from '../media.js';
import { seaWeather } from '../neighbours.js';
import { bridges, onPorch } from '../town.js';
import { fade, pairInProgress, piano, score } from './score.js';

const cues = {
  horn: 0.27,
  hinge: 0.34,
  creak: 0.27,
  latch: 0.64,
  click: 0.54,
  shutter: 0.94,
  bell: 0.47,
  rope: 0.39,
  splash: 0.52,
  gull: 0.22,
};
// Leave the air around each recording but align its first transient
// with the simulated gesture (seconds from the start of the decoded take).
const attack = { knock: 0.04, latch: 0.076, boot: 0.045, deck: 0.04, board: 0.013 };
const bellRates = [0.819, 1, 1.183];
const barkRates = [1, 0.974, 1.018, 0.991, 1.031, 0.983];
const boots = {
  bakery: { rate: 0.83, power: 0.51 },
  kiosk: { rate: 1.39, power: 0.29 },
  cabin: { rate: 1.1, power: 0.4 },
  bath: { rate: 0.89, power: 0.46 },
  station: { rate: 0.79, power: 0.56 },
};

export function mixer(files, browser) {
  let context, master, musicBus, keys;
  let muted = false,
    music = true,
    paused = false,
    pending = false,
    disabled = false;
  let previous, lastPhase, lastStep, lastGull, lastBark, heardPier, duckUntil, heel, barkIndex;
  const beds = {},
    samples = {},
    effects = new Set();

  function bed(source) {
    const level = context.createGain();
    level.gain.value = 0;
    source.connect(level);
    level.connect(master);
    return { level, target: 0 };
  }
  async function startSea() {
    // A looping HTML media element can insert a short seek gap. Decode
    // the surf once so its crossfade wraps on the audio thread instead.
    const response = await browser.fetch(media('sea.mp3'));
    if (!response.ok) return;
    const buffer = await context.decodeAudioData(await response.arrayBuffer());
    const voice = context.createBufferSource();
    voice.buffer = buffer;
    voice.loop = true;
    beds.sea = bed(voice);
    voice.start(context.currentTime);
  }
  function enable(resuming = false) {
    if (disabled || !browser.AudioContext) return;
    // A restart from the title may be the first gesture. Its confirmation
    // still owns the pause until the dialog's asynchronous close event.
    pending = paused;
    if (paused) return;
    if (!context) {
      try {
        context = new browser.AudioContext();
        master = context.createGain();
        master.gain.value = muted ? 0 : 1;
        master.connect(context.destination);
        musicBus = { level: context.createGain(), target: music ? 1 : 0 };
        musicBus.level.gain.value = musicBus.target;
        musicBus.level.connect(master);
        keys = piano(context, musicBus.level, (url) => browser.fetch(url));
      } catch {
        disabled = true;
        context = null;
        return;
      }
      for (const [name, url] of Object.entries(files)) {
        const bytes = Uint8Array.from(atob(url.split(',')[1]), (ch) => ch.charCodeAt(0));
        context
          .decodeAudioData(bytes.buffer)
          .then((audio) => {
            samples[name] = audio;
          })
          .catch(() => {});
      }
      startSea().catch(() => {});
      try {
        const el = new browser.Audio(media('rain.mp3'));
        el.loop = true;
        el.playsInline = true;
        beds.rain = { el, ...bed(context.createMediaElementSource(el)) };
      } catch {
        /* A missing stream must not break effects or input. */
      }
    }
    // Also recover from an interrupted iOS context after switching apps.
    if (resuming || context.state !== 'running') context.resume().catch(() => {});
    const el = beds.rain?.el;
    if (el?.paused && !el.error) el.play().catch(() => {});
  }

  function begin(g) {
    if (previous === g) return;
    for (const voice of effects) voice.stop();
    effects.clear();
    keys.reset();
    lastPhase = null;
    lastStep = heel = barkIndex = 0;
    lastGull = -22;
    lastBark = duckUntil = -1;
    heardPier = false;
    previous = g;
  }
  function play(name, volume, pan = 0, rate = 1, options = {}) {
    if (muted || paused || !samples[name] || context.state !== 'running') return;
    const source = context.createBufferSource();
    const gain = context.createGain();
    const start = context.currentTime + (options.delay ?? 0);
    source.buffer = samples[name];
    source.playbackRate.value = rate;
    gain.gain.value = volume;
    source.connect(gain);
    let tail = gain;
    if (options.lowpass) {
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = options.lowpass;
      filter.Q.value = 0.45;
      tail.connect(filter);
      tail = filter;
    }
    if (context.createStereoPanner && Math.abs(pan) > 0.02) {
      const stereo = context.createStereoPanner();
      stereo.pan.value = Math.min(0.9, Math.max(-0.9, pan));
      tail.connect(stereo);
      tail = stereo;
    }
    tail.connect(master);
    effects.add(source);
    source.onended = () => effects.delete(source);
    const offset = options.offset ?? attack[name] ?? 0;
    if (options.length) {
      const end = start + options.length;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(volume, start + 0.009);
      gain.gain.setValueAtTime(volume, end - 0.05);
      gain.gain.linearRampToValueAtTime(0, end);
      source.start(start, offset, options.length * rate);
    } else source.start(start, offset);
  }

  function foot(e, far, pan) {
    const wet = e.type === 'stride' || e.type === 'wetFoot';
    const land = e.type !== 'foot';
    const id = e.type === 'stride' ? 'station' : e.id;
    const { rate, power } = boots[id] ?? boots.cabin;
    play(
      heel++ % 2 ? 'boot' : 'deck',
      far * power * (land ? 1.18 : 1),
      pan,
      rate,
      id === 'kiosk' ? { length: 0.19 } : undefined,
    );
    if (id === 'bath' && land) {
      play('creak', far * 0.19, pan, 0.89, { length: 0.48, delay: 0.048 });
      play('steam', far * 0.31, pan, 1, { delay: 0.133 });
    }
    if (wet) play('splash', far * 0.4, pan, 0.95, { delay: 0.06, length: 0.65 });
    if (e.type === 'safe') play('bell', far * 0.3, pan, 1, { delay: 0.11 });
  }

  function event(e, g) {
    if (!context || paused) return;
    begin(g);
    const dx = e.x - g.dog.x,
      dz = e.z - g.dog.z;
    const pan = dx / 8;
    const far = Math.min(1, 6 / Math.max(1, Math.hypot(dx, dz)));
    if (e.type === 'listen') {
      duckUntil = g.time + 0.96;
    } else if (e.type === 'knock') {
      duckUntil = Math.max(duckUntil, g.time + 0.33);
      if (e.distant || g.phase === 'lookout') {
        play('knock', 0.55, pan, 1, { lowpass: 1860 });
      } else play('knock', g.phase === 'wake' ? 0.54 : 0.76, pan, g.phase === 'wake' ? 1.13 : 1);
    } else if (e.type === 'bark') {
      const quick = g.time - lastBark < 0.45;
      const soft = ['homeward', 'reply', 'threshold'].includes(g.phase);
      const volume = g.time < duckUntil || g.port.listening ? 0.24 : soft || quick ? 0.34 : 0.46;
      const pitch = barkRates[barkIndex++ % barkRates.length];
      play(soft || quick ? 'answer' : 'bark', volume, 0, pitch * (soft ? 0.93 : quick ? 1.12 : 1));
      lastBark = g.time;
    } else if (e.type === 'crate') {
      // Rope fibre sliding, then a short knock as the crate settles.
      play('rope', far * 0.43, pan, 0.78, { offset: 0.68, length: 0.36 });
      play('board', far * 0.51, pan, 0.77, { delay: 0.33 });
    } else if (['foot', 'wetFoot', 'stride', 'land', 'safe'].includes(e.type)) {
      foot(e, far, pan);
    } else if (e.type === 'bell') {
      // Answering the last bell can start the next demonstration on the
      // same tick. The visual flash may have cleared by the time we mix.
      const tone = bellRates[e.tone];
      // Let the vane click into place before the mill answers. The tower
      // must always ring exactly on the flash, even after a fast bark.
      const delay = !tone && g.phase === 'port' && g.time === lastBark ? 0.31 : 0;
      play('bell', cues.bell, pan, tone ?? 1, { delay });
    } else if (e.type in cues) {
      const reach = ['horn', 'gull'].includes(e.type) ? 1 : far;
      const vane = e.type === 'latch' && g.phase === 'port' && g.time === lastBark;
      const foghorn = e.type === 'horn' && g.phase === 'port';
      const delay = vane ? 0.17 : foghorn ? 0.57 : 0;
      play(e.type === 'hinge' ? 'creak' : e.type, cues[e.type] * reach, pan, 1, { delay });
    }
  }

  function update(g) {
    if (!context || paused) return;
    begin(g);
    const pair = g.time < duckUntil || pairInProgress(g);
    const dog = g.dog;
    if (dog.speed > 0.38 && g.time - lastStep > 0.161 && !g.card && !pair) {
      const home = g.phase === 'homeward';
      const timber = home && bridges.some((b) => dog.x > b.left && dog.x < b.right);
      play('board', 0.188, 0, heel++ % 2 ? 1.182 : 1.066);
      if (home && !timber && !onPorch(dog) && heel % 2) {
        play('splash', 0.092, 0, 1.24, { length: 0.19 });
      }
      if (timber && !heardPier) {
        play('creak', 0.14, 0, 0.77, { length: 0.65 });
        heardPier = true;
      }
      lastStep = g.time;
    }
    if (lastPhase === 'wake' && g.phase === 'call') {
      play('gull', 0.11, -0.63);
      lastGull = g.time;
    } else if (
      g.time - lastGull > 26 &&
      ['call', 'herd', 'port', 'walk'].includes(g.phase) &&
      !g.card &&
      !pair &&
      !g.port.inTower
    ) {
      play('gull', 0.17, Math.sin(g.time) * 0.73);
      lastGull = g.time;
    }
    const weather = seaWeather(g);
    const sheltered =
      ['reply', 'threshold', 'board'].includes(g.phase) || (g.phase === 'homeward' && onPorch(dog));
    const quiet = g.card || g.phase === 'signal' || sheltered;
    const duck = pair ? 0.45 : 1;
    const sea = g.phase === 'win' ? 0.13 : quiet ? 0.49 : 1 + weather * 0.58;
    const rain = Math.max(0, weather - 0.18) * (sheltered ? 0.4 : 1);
    if (beds.sea) fade(context, beds.sea, 0.178 * sea * duck, 0.42, pair ? 0.042 : 0.21);
    if (beds.rain) fade(context, beds.rain, 0.48 * rain * duck, 0.42, pair ? 0.042 : 0.21);
    const cue = score(g);
    cue.level *= duck;
    // Let the bark through quickly, without pumping the sea or interrupting
    // the long piano fades. The knocks and listening already have space.
    const barking = g.time - lastBark < 0.29 && !pair && !g.port.listening;
    fade(context, musicBus, !music ? 0 : barking ? 0.56 : 1, 0.081, 0.021);
    keys.update(cue, music && !muted);
    lastPhase = g.phase;
  }
  return {
    enable,
    event,
    update,
    pause(value) {
      paused = value;
      if (value && context) {
        context.suspend().catch(() => {});
        beds.rain?.el.pause();
      } else if (!value && (context || pending)) enable(true);
    },
    toggle() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 1;
      return muted;
    },
    toggleMusic() {
      music = !music;
      if (musicBus) fade(context, musicBus, music ? 1 : 0, 0.081, 0.021);
      return music;
    },
  };
}
