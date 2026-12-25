import bark from './audio/bark.mp3';
import boot from './audio/boot.mp3';

// Unlock on user gesture. Decoding must never hold up movement or input.
export function audioBank() {
  let context,
    muted = false,
    disabled = false;
  const samples = {};
  function enable() {
    if (!window.AudioContext || disabled) return;
    if (!context) {
      try {
        context = new AudioContext();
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
    gain.connect(context.destination);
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
  return {
    enable,
    click,
    play,
    toggle() {
      enable();
      muted = !muted;
      return muted;
    },
  };
}
