import bark from './audio/bark.mp3';
import boot from './audio/boot.mp3';

// Unlock on user gesture. Decoding must never hold up movement or input.
export function audioBank() {
  let context,
    master,
    muted = false,
    disabled = false;
  const samples = {};
  function enable() {
    if (!window.AudioContext || disabled) return;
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
      for (const [name, url] of Object.entries({ bark, boot })) {
        const bytes = Uint8Array.from(atob(url.split(',')[1]), (ch) => ch.charCodeAt(0));
        context
          .decodeAudioData(bytes.buffer)
          .then((audio) => (samples[name] = audio))
          .catch(() => {});
      }
    }
    if (context.state === 'suspended') context.resume().catch(() => {});
  }
  function play(name, rate, vol, delay = 0) {
    if (muted || !samples[name] || context.state !== 'running') return;
    const source = context.createBufferSource(),
      gain = context.createGain();
    source.buffer = samples[name];
    source.playbackRate.value = rate;
    source.connect(gain);
    gain.gain.value = vol;
    gain.connect(master);
    source.start(context.currentTime + delay);
  }
  // Brief mechanical ticks. The shutter releases its spring on the second click.
  function click(shutter) {
    if (muted || !context || context.state !== 'running') return;
    if (!samples.click) {
      const size = Math.round(context.sampleRate * 0.056);
      const buffer = context.createBuffer(1, size, context.sampleRate),
        out = buffer.getChannelData(0);
      for (let i = 0; i < size; i++) {
        const s = i / context.sampleRate;
        out[i] = (Math.random() - 0.5 + 0.45 * Math.sin(s * 9580)) * Math.exp(-103 * s);
      }
      samples.click = buffer;
    }
    play('click', shutter ? 0.72 : 1.55, shutter ? 0.68 : 0.49);
    if (shutter) play('click', 0.484, 0.49, 0.084);
  }
  // A pair of short wood resonances carries the same rhythm at all
  // three distances. The warning horn and the hinge are single effects.
  function story(name) {
    if (!['knock', 'horn', 'hinge', 'creak', 'latch', 'stride'].includes(name)) return false;
    if (!context || context.state !== 'running' || muted) return true;
    if (name === 'stride') {
      play('boot', 0.588, 0.484);
      return true;
    }
    if (!samples[name]) {
      const length = { knock: 0.245, horn: 1.756, hinge: 0.803, creak: 0.387, latch: 0.174 }[name];
      const hz = context.sampleRate;
      const buffer = context.createBuffer(1, Math.ceil(hz * length), hz);
      const data = buffer.getChannelData(0);
      let phase = 0;
      for (let i = 0; i < data.length; i++) {
        const s = i / hz,
          u = s / length;
        const noise = Math.random() - 0.5;
        let v;
        if (name === 'horn') {
          phase += ((128 + 3.46 * Math.sin(u * 2.99) + 0.47 * Math.sin(u * 37)) * Math.PI * 2) / hz;
          v =
            Math.sin(u * Math.PI) ** 0.82 *
            (0.132 * Math.sin(phase) + 0.087 * Math.sin(1.989 * phase) + 0.044 * Math.sin(phase * 3.018));
        } else if (name === 'hinge' || name === 'creak') {
          phase +=
            ((name === 'hinge' ? 378 - 127 * u : 202 + 144 * u) *
              (1 + 0.031 * Math.sin(u * 37) + 0.166 * noise) *
              Math.PI *
              2) /
            hz;
          v =
            Math.sin(u * Math.PI) *
            (0.47 + 0.24 * Math.cos(phase * 0.125)) *
            (0.139 * Math.sin(phase) + 0.076 * Math.sin(phase * 2.024) + 0.058 * noise);
        } else {
          const q = s * (name === 'knock' ? 1 : 1.67);
          v =
            0.41 * Math.sin(1460 * q) * Math.exp(-24 * q) +
            0.275 * Math.sin(2510 * q) * Math.exp(-45 * q) +
            (0.206 * Math.sin(4180 * q) + noise * 0.76) * Math.exp(-121 * q);
        }
        data[i] = v;
      }
      samples[name] = buffer;
    }
    play(name, 1, 1);
    return true;
  }
  return {
    story,
    pause(value) {
      if (!context) return;
      if (value) context.suspend().catch(() => {});
      else enable();
    },
    enable,
    click,
    play,
    toggle() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 1;
      return muted;
    },
  };
}
