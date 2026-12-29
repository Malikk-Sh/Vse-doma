import test from 'node:test';
import assert from 'node:assert/strict';
import { Harbour } from '../src/game.js';
import { mixer } from '../src/audio/mixer.js';
import { score, piano } from '../src/audio/score.js';
import { bells, patterns } from '../src/port.js';
import { knocks } from '../src/story.js';

// Record actual calls made by the game mixer. A "file" decodes to its own
// name; tests don't require browser globals, MP3 decoders or a sound card.
function audio({ mono, failed, start = true } = {}) {
  const sources = [],
    streams = [],
    downloads = [];
  const param = () => ({
    value: 1,
    cancelScheduledValues() {},
    setValueAtTime(v) {
      this.value = v;
    },
    setTargetAtTime(v) {
      this.value = v;
    },
    linearRampToValueAtTime(v) {
      this.value = v;
    },
  });
  const node = () => ({
    connect(to) {
      this.output = to;
    },
  });
  const browser = {
    AudioContext: class {
      state = 'running';
      currentTime = 0;
      destination = node();
      async suspend() {
        this.state = 'suspended';
      }
      async resume() {
        this.state = 'running';
      }
      async decodeAudioData(bytes) {
        return new TextDecoder().decode(bytes);
      }
      createGain() {
        return { ...node(), gain: param() };
      }
      createBiquadFilter() {
        return { ...node(), frequency: param(), Q: param() };
      }
      createStereoPanner = mono ? undefined : () => ({ ...node(), pan: param() });
      createMediaElementSource(el) {
        return el;
      }
      createBufferSource() {
        return {
          ...node(),
          playbackRate: param(),
          start(at, offset, length) {
            Object.assign(this, { at, offset, length });
            sources.push(this);
          },
          stop() {
            this.stopped = true;
          },
        };
      }
    },
    Audio: class {
      paused = true;
      constructor(url) {
        this.url = url;
        streams.push(this);
      }
      connect = node().connect;
      pause() {
        this.paused = true;
      }
      async play() {
        this.paused = false;
      }
    },
    async fetch(url) {
      const file = url.slice(2, -4);
      downloads.push(file);
      if (failed === file) throw new Error('offline');
      return { ok: true, arrayBuffer: async () => new TextEncoder().encode(file) };
    },
  };
  const names = [
    'bell',
    'horn',
    'gull',
    'knock',
    'latch',
    'boot',
    'deck',
    'creak',
    'board',
    'rope',
    'splash',
    'steam',
    'bark',
    'answer',
  ];
  const effects = Object.fromEntries(names.map((name) => [name, 'data:audio/mpeg;base64,' + btoa(name)]));
  const bank = mixer(effects, browser);
  const game = new Harbour();
  async function cue(phase, age = 0) {
    game.enter(phase);
    game.age = age;
    bank.update(game);
    await new Promise((resolve) => setImmediate(resolve));
    bank.update(game);
  }
  if (start) bank.enable();
  const starts = (name) => sources.filter((s) => s.buffer === name);
  return { game, bank, sources, streams, starts, downloads, cue, browser };
}

test('A restart from the title unlocks sound when its confirmation closes', async () => {
  const { bank, streams, starts, cue } = audio({ start: false });
  bank.pause(true);
  bank.pause(false);
  assert.equal(streams.length, 0);
  bank.pause(true);
  bank.enable();
  bank.pause(false);
  await cue('herd');
  assert.equal(streams.length, 1);
  assert.equal(streams[0].url, './rain.mp3');
  assert.equal(starts('sea').length, 1);
  assert.ok(starts('sea')[0].loop);
  assert.equal(starts('port').length, 1);
});

test('The morning gull only calls once. The mill latch, light and ferry answer in sequence', async () => {
  const { game, bank, starts, cue } = audio();
  await cue('wake');
  game.time = 5.86;
  await cue('call');
  assert.equal(starts('gull').length, 1);
  await cue('port');
  const order = ['bark', 'latch', 'bell', 'horn'];
  for (const type of order) bank.event({ type, ...game.dog }, game);
  const times = order.map((name) => starts(name)[0].at);
  for (let i = 1; i < times.length; i++) assert.ok(times[i] > times[i - 1]);
  bank.event({ type: 'bell', tone: 1, ...game.dog }, game);
  assert.equal(starts('bell')[1].at, 0);
});

test('A late port decode cannot start over the Aria after a scene change', async () => {
  const { browser, starts } = audio({ start: false });
  const context = new browser.AudioContext();
  const decode = context.decodeAudioData;
  let release;
  context.decodeAudioData = (bytes) =>
    new TextDecoder().decode(bytes) === 'port'
      ? new Promise((resolve) => {
          release = () => resolve('port');
        })
      : decode(bytes);
  const keys = piano(context, context.destination, browser.fetch);
  const next = () => new Promise((resolve) => setImmediate(resolve));
  keys.update({ name: 'port', level: 1 }, true);
  await next();
  const cue = { name: 'aria', level: 1 };
  keys.update(cue, true);
  await next();
  keys.update(cue, true);
  release();
  await next();
  keys.update(cue, true);
  assert.equal(starts('port').length, 0);
  assert.equal(starts('aria').length, 1);
});

test('A bark briefly makes room in the piano only, with different inflections and no restart', async () => {
  const { game, bank, starts, streams, cue } = audio();
  await cue('herd');
  const voice = starts('port')[0];
  const bus = voice.output.output.gain;
  const beds = () => [...streams, ...starts('sea')].map((stream) => stream.output.gain.value);
  const ambient = beds();
  const bark = () => bank.event({ type: 'bark', ...game.dog }, game);
  for (let i = 0; i < 4; i++) {
    bark();
    game.time += 0.1;
    bank.update(game);
    assert.ok(bus.value > 0.45 && bus.value < 0.7);
    assert.deepEqual(beds(), ambient);
    game.time += 0.45;
    bank.update(game);
    assert.equal(bus.value, 1);
  }
  const rates = starts('bark').map((s) => s.playbackRate.value);
  assert.equal(new Set(rates).size, 4);
  assert.ok(rates.every((r) => Math.abs(r - 1) < 0.04));
  bank.toggleMusic();
  bark();
  bank.update(game);
  assert.equal(bus.value, 0);
  assert.deepEqual(starts('port'), [voice]);
});

test('Music enters at the courtyard, leaves space for the bakery and continues into the port', async () => {
  const { game, bank, starts, cue } = audio();
  await cue('call');
  assert.equal(starts('port').length, 0);
  game.dog.x = -14;
  bank.update(game);
  const voice = starts('port')[0];
  const level = voice.output.gain.value;
  assert.ok(level > 0);
  game.dog.x = -5.8;
  bank.update(game);
  assert.equal(voice.output.gain.value, 0);
  await cue('herd');
  assert.ok(voice.output.gain.value > level);
  assert.deepEqual(starts('port'), [voice]);
  assert.equal(starts('aria').length, 0);
});

test('The four lights bring the same phrase forward after each reply, in any order', async () => {
  const { game, bank, starts, cue } = audio();
  await cue('port');
  const voice = starts('port')[0];
  const gain = voice.output.gain;
  let level = gain.value;
  for (const i of [3, 0, 1, 2]) {
    game.port.selected = i;
    game.port.stamp = game.time;
    game.port.finished[i] = true;
    game.port.inTower = i === 1;
    bank.update(game);
    assert.ok(gain.value < level);
    game.time += 1.5;
    bank.update(game);
    assert.ok(gain.value > level && gain.value <= 0.61);
    level = gain.value;
  }
  assert.deepEqual(starts('port'), [voice]);
  assert.equal(starts('aria').length, 0);
});

test('The tower and the player sound the same bells even as the next phrase resets the flash', async () => {
  const { game, bank, starts, cue } = audio();
  await cue('port');
  Object.assign(game.dog, { x: 38, z: -14.45 });
  for (let i = 0; i < 180; i++) game.tick();
  assert.equal(game.port.listening, false);
  for (const index of patterns[0]) {
    Object.assign(game.dog, bells[index]);
    game.bark();
    for (let i = 0; i < 14; i++) game.tick();
  }
  assert.equal(game.port.listening, true);
  assert.equal(game.port.flash, -1);
  for (const event of game.events) bank.event(event, game);
  const rates = starts('bell').map((voice) => voice.playbackRate.value);
  assert.equal(rates.length, 4);
  assert.notEqual(rates[0], rates[1]);
  assert.deepEqual(rates.slice(0, 2), rates.slice(2));
});

test('A single port take survives the flyover, bells, photo, silence, settings, and background pause', async () => {
  const { game, bank, streams, starts, cue } = audio();
  await cue('wake');
  assert.equal(starts('port').length, 0);
  await cue('herd');
  const voice = starts('port')[0];
  const piano = voice.output.gain;
  const full = piano.value;
  assert.ok(voice.loop && full > 0);
  await cue('signal');
  assert.ok(piano.value < full);
  await cue('port');
  game.card = {};
  bank.update(game);
  assert.ok(piano.value < full);
  game.card = null;
  game.port.listening = true;
  bank.update(game);
  assert.ok(piano.value < full);
  game.port.listening = false;
  bank.pause(true);
  assert.ok(streams.every((s) => s.paused));
  bank.toggleMusic();
  bank.pause(false);
  assert.ok(streams.every((s) => !s.paused));
  assert.equal(starts('sea').length, 1);
  assert.ok(!starts('sea')[0].stopped);
  assert.equal(voice.output.output.gain.value, 0);
  bank.toggleMusic();
  await cue('sailhome');
  assert.equal(piano.value, 0);
  await cue('arrival');
  assert.equal(piano.value, full);
  assert.deepEqual(starts('port'), [voice]);
  assert.ok(!voice.stopped);
});

test('The return trip has no piano. Aria only starts with the lamp, once per game', async () => {
  const { game, bank, starts, cue } = audio();
  await cue('bath');
  const port = starts('port')[0];
  for (const phase of ['lookout', 'back', 'homeward', 'reply', 'threshold', 'board']) {
    await cue(phase);
    assert.ok(port.stopped);
    assert.equal(starts('aria').length, 0);
  }
  await cue('board', 1.8);
  const aria = starts('aria')[0];
  assert.ok(!aria.loop);
  assert.ok(aria.output.gain.value > 0);
  assert.equal(starts('aria').length, 1);
  bank.toggle();
  await cue('voyage');
  bank.toggle();
  await cue('win', 105);
  assert.equal(starts('aria').length, 1);
  const next = new Harbour();
  bank.update(next);
  assert.ok(aria.stopped);
  assert.equal(score(next).level, 0);
  next.enter('board');
  next.age = 2;
  for (let i = 0; i < 2; i++) {
    bank.update(next);
    await new Promise((resolve) => setImmediate(resolve));
  }
  assert.equal(starts('aria').length, 2);
  assert.equal(game.phase, 'win');
});

test('A missed download does not cause a retry loop, stop effects or suppress the next piece', async () => {
  const { game, bank, starts, downloads, cue } = audio({ failed: 'port' });
  await cue('herd');
  for (let i = 0; i < 10; i++) bank.update(game);
  bank.event({ type: 'bark', ...game.dog }, game);
  assert.equal(starts('bark').length, 1);
  assert.equal(starts('port').length, 0);
  await cue('board', 1.8);
  assert.equal(starts('aria').length, 1);
  assert.deepEqual(downloads, ['sea', 'port', 'aria']);
});

test('Dry heels, the crate, a wet step, steam and the answer are separate recordings', async () => {
  const { game, bank, starts, sources, cue } = audio();
  await cue('herd');
  const emit = (type, id) => bank.event({ type, id, ...game.dog }, game);
  emit('land', 'bakery');
  const heavy = sources.at(-1);
  emit('land', 'kiosk');
  const light = sources.at(-1);
  assert.ok(heavy.playbackRate.value < light.playbackRate.value);
  assert.ok(light.length > 0);
  emit('crate');
  assert.equal(starts('rope').length, 1);
  emit('land', 'bath');
  assert.equal(starts('steam').length, 1);
  assert.equal(starts('creak').length, 1);
  assert.equal(starts('splash').length, 0);
  emit('wetFoot', 'bath');
  assert.equal(starts('splash').length, 1);
  emit('stride');
  assert.equal(starts('splash').length, 2);
  emit('bark');
  game.time += 0.21;
  emit('bark');
  assert.equal(starts('answer').length, 1);
  bank.toggle();
  const count = sources.length;
  emit('bark');
  emit('knock');
  emit('land', 'bath');
  assert.equal(sources.length, count);
});

test('The whole pair ducks waves, rain and piano. A distant knock remains distinct in mono', async () => {
  for (const mono of [true, false]) {
    const { game, bank, streams, starts, cue } = audio({ mono });
    await cue('rescue');
    const bus = [...streams, starts('sea')[0], starts('port')[0]].map((v) => v.output.gain);
    const loud = bus.map((b) => b.value);
    const emit = (type) => bank.event({ type, x: game.dog.x - 24, z: 0 }, game);
    emit('listen');
    for (const time of [0.07, 0.2, 0.44, 0.61, 0.84]) {
      game.time = time;
      bank.update(game);
      bus.forEach((b, i) => assert.ok(b.value < loud[i] * 0.51));
    }
    game.time = 1.3;
    bank.update(game);
    assert.deepEqual(
      bus.map((b) => b.value),
      loud,
    );
    await cue('lookout', knocks.lookout[0]);
    emit('knock');
    const distant = starts('knock')[0].output;
    assert.equal(distant.output.type, 'lowpass');
    if (!mono) assert.ok(distant.output.output.pan.value < -0.5);
    await cue('reply', knocks.reply[0]);
    emit('knock');
    assert.ok(distant.gain.value < starts('knock')[1].output.gain.value);
  }
});

test('Climbing quiets the surf without a new stream. Reversing adds no creak spam. Each horn keeps its own voice in mono', async () => {
  for (const mono of [true, false]) {
    const { game, bank, streams, starts, cue } = audio({ mono });
    await cue('port', 4);
    const d = game.dog;
    Object.assign(d, { x: 17, z: 0, speed: 1, yaw: Math.PI });
    game.time = 11;
    bank.update(game);
    const surf = starts('sea')[0].output.gain,
      base = surf.value;
    d.z = -5.95;
    for (let i = 0; i < 6; i++) {
      game.time += 0.19;
      d.yaw = i % 2 ? 0 : Math.PI;
      bank.update(game);
    }
    assert.equal(starts('creak').length, 1);
    assert.ok(surf.value < base && surf.value > base * 0.41);
    d.z = -14.45;
    bank.update(game);
    assert.ok(surf.value < base * 0.41);
    assert.equal(starts('sea').length, 1);
    assert.equal(streams.length, 1);
    const level = score(game).level;
    game.port.survey = { job: 2, age: 0.84 };
    assert.ok(score(game).level < level * 0.2);
    bank.event({ type: 'distant', job: 2, x: 11, z: 16 }, game);
    bank.event({ type: 'distant', job: 3, x: 42, z: 17 }, game);
    const crane = starts('rope').at(-1).output.output,
      bird = starts('gull').at(-1).output.output;
    assert.equal(crane.type, 'lowpass');
    assert.equal(bird.type, 'lowpass');
    if (!mono) assert.ok(crane.output.pan.value > 0 && bird.output.pan.value < 0);
    game.port.survey = null;
    d.z = 1;
    bank.update(game);
    assert.equal(surf.value, base);
    assert.equal(starts('port').length, 1);
  }
});

test('First flight reuses a short wind buffer and respects stereo, mute and pause', async () => {
  for (const mono of [true, false]) {
    const { game, bank, sources, browser, starts, cue } = audio({ mono, start: false });
    const data = [];
    const prototype = browser.AudioContext.prototype;
    prototype.sampleRate = 44100;
    prototype.createBuffer = (channels, count) => {
      assert.equal(channels, 1);
      const samples = new Float32Array(count);
      data.push(samples);
      return { getChannelData: () => samples };
    };
    bank.enable();
    await cue('port', 4);
    Object.assign(game.dog, { x: 50, z: 20 });
    const call = (call, x) => bank.event({ type: 'fledge', x, z: 19, call }, game);
    const wings = () => sources.filter((s) => typeof s.buffer?.getChannelData === 'function');
    call('invite', 43);
    call('push', 43);
    call('wing', 48);
    assert.equal(wings().length, 2);
    assert.equal(data.length, 1);
    assert.ok(data[0].length < 0.16 * prototype.sampleRate);
    assert.ok(data[0].some((v) => v > 0.34));
    assert.equal(
      data[0].every((v) => Math.abs(v) <= 1),
      true,
    );
    if (!mono)
      assert.ok(wings()[0].output.output.output.pan.value < wings()[1].output.output.output.pan.value);
    bank.toggle();
    call('wing', 49);
    bank.toggle();
    bank.pause(true);
    call('wing', 50);
    bank.pause(false);
    assert.equal(wings().length, 2);
    call('land', 50);
    call('mum', 42);
    assert.ok(starts('gull').at(-2).playbackRate.value > starts('gull').at(-1).playbackRate.value);
  }
});
