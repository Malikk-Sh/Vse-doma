import { seaWeather } from './neighbours.js';
import bark from './audio/bark.mp3';
import answer from './audio/answer.mp3';
import boot from './audio/boot.mp3';
import deck from './audio/deck.mp3';
import board from './audio/board.mp3';
import horn from './audio/horn.mp3';
import creak from './audio/creak.mp3';
import latch from './audio/latch.mp3';
import click from './audio/click.mp3';
import shutter from './audio/shutter.mp3';
import knock from './audio/knock.mp3';
import bell from './audio/bell.mp3';
import rope from './audio/rope.mp3';
import splash from './audio/splash.mp3';
import gull from './audio/gull.mp3';

const files = {
  bark,
  answer,
  boot,
  deck,
  board,
  horn,
  creak,
  latch,
  click,
  shutter,
  knock,
  bell,
  rope,
  splash,
  gull,
};
const cues = {
  knock: 0.77,
  horn: 0.27,
  hinge: 0.39,
  creak: 0.32,
  latch: 0.74,
  click: 0.54,
  shutter: 0.94,
  bell: 0.47,
  rope: 0.39,
  splash: 0.57,
  gull: 0.22,
};
const sample = { hinge: 'creak' };
const volumes = { sea: 0.196, rain: 0.566, port: 0.64, aria: 0.79 };

// The long takes stream separately. All three media elements are unlocked
// by the Play button, including the piano that will only be heard later.
export function audioBank() {
  let context,
    master,
    muted = false,
    music = true,
    paused = false,
    disabled = false;
  let lastStep = 0,
    lastGull = -22,
    barkIndex = 0,
    heel = 0,
    lastPhase,
    previous;
  const beds = {},
    samples = {};
  function startBed(name) {
    const el = new Audio('./' + name + '.mp3');
    el.loop = true;
    el.playsInline = true;
    const level = context.createGain();
    level.gain.value = 0;
    context.createMediaElementSource(el).connect(level);
    level.connect(master);
    beds[name] = { el, level, target: 0 };
  }
  function enable() {
    if (disabled || !window.AudioContext || paused) return;
    if (!context) {
      try {
        context = new AudioContext();
        master = context.createGain();
        master.gain.value = muted ? 0 : 1;
        master.connect(context.destination);
      } catch {
        disabled = true;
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
      for (const name of Object.keys(volumes)) {
        try {
          startBed(name);
        } catch {
          /* A missing stream must not break effects or input. */
        }
      }
    }
    if (context.state === 'suspended') context.resume().catch(() => {});
    for (const { el } of Object.values(beds)) if (el.paused && !el.error) el.play().catch(() => {});
  }
  function play(name, volume, pan = 0, rate = 1) {
    if (muted || paused || !samples[name] || context.state !== 'running') return;
    const source = context.createBufferSource(),
      gain = context.createGain();
    source.buffer = samples[name];
    source.playbackRate.value = rate;
    gain.gain.value = volume;
    source.connect(gain);
    if (context.createStereoPanner && Math.abs(pan) > 0.02) {
      const stereo = context.createStereoPanner();
      stereo.pan.value = Math.min(0.91, Math.max(-0.91, pan));
      gain.connect(stereo);
      stereo.connect(master);
    } else gain.connect(master);
    source.start();
  }
  function event(e, g) {
    const dx = e.x - g.dog.x,
      dz = e.z - g.dog.z;
    const dist = Math.hypot(dx, dz);
    const pan = dx / 8;
    const far = ['knock', 'horn', 'bell', 'gull'].includes(e.type) ? 1 : Math.min(1, 6 / Math.max(1, dist));
    if (e.type === 'bark') {
      play(barkIndex++ % 4 === 2 || g.phase === 'threshold' ? 'answer' : 'bark', 0.48);
    } else if (e.type === 'foot' || e.type === 'stride') {
      play(
        heel++ % 2 ? 'boot' : 'deck',
        far * (e.id === 'kiosk' ? 0.29 : 0.48),
        pan,
        e.type === 'stride' ? 0.89 : 1,
      );
      if (e.type === 'stride') play('splash', 0.489, pan);
    } else if (e.type === 'land' || e.type === 'safe') {
      play('boot', far * 0.71, pan, 0.95);
      play(e.type === 'safe' ? 'bell' : 'splash', far * 0.32, pan);
    } else if (e.type === 'bell' && g.port?.flash >= 0) {
      play('bell', cues.bell, pan, [0.819, 1, 1.183][g.port.flash]);
    } else if (e.type in cues) play(sample[e.type] || e.type, cues[e.type] * far, pan);
  }
  function mix(name, target) {
    const b = beds[name];
    if (!b) return;
    target *= volumes[name];
    if (Math.abs(b.target - target) < 0.001) return;
    if (!b.target && target && name !== 'sea') b.el.currentTime = 0;
    b.target = target;
    b.level.gain.setTargetAtTime(target, context.currentTime, target ? 0.45 : 0.288);
  }
  function update(g) {
    if (!context || paused) return;
    if (previous !== g) {
      lastStep = 0;
      lastGull = -22;
      barkIndex = 0;
      previous = g;
    }
    if (g.dog.speed > 0.38 && g.time - lastStep > 0.161 && !g.card) {
      play('board', 0.197, 0, heel++ % 2 ? 1.182 : 1.066);
      if (g.phase === 'homeward' && heel % 3 === 0) play('splash', 0.082, 0, 1.22);
      lastStep = g.time;
    }
    if (g.time - lastGull > 26 && ['call', 'herd', 'port', 'walk'].includes(g.phase) && !g.card) {
      play('gull', 0.183, Math.sin(g.time) * 0.73);
      lastGull = g.time;
    }
    const quiet = g.card || ['signal', 'threshold', 'reply', 'lookout'].includes(g.phase);
    const musicOn = music && !quiet;
    const home = ['back', 'homeward', 'board', 'voyage', 'win'].includes(g.phase);
    mix('sea', g.phase === 'win' ? 0.13 : quiet ? 0.45 : 1 + seaWeather(g) * 0.95);
    mix('rain', Math.max(0, seaWeather(g) - 0.18));
    mix(
      'port',
      musicOn && ['herd', 'port', 'walk', 'sail', 'rescue', 'arrival', 'bath'].includes(g.phase)
        ? g.port?.listening
          ? 0.16
          : 1
        : 0,
    );
    mix('aria', musicOn && home ? 1 : 0);
    if (lastPhase === 'wake' && g.phase === 'call') play('gull', 0.11, -0.63);
    lastPhase = g.phase;
  }
  return {
    enable,
    event,
    update,
    pause(value) {
      paused = value;
      if (!context) return;
      if (value) {
        context.suspend().catch(() => {});
        for (const { el } of Object.values(beds)) el.pause();
      } else enable();
    },
    toggle() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 1;
      return muted;
    },
    toggleMusic() {
      music = !music;
      return music;
    },
  };
}
