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
  function play(name, rate, vol) {
    if (muted || !samples[name] || context.state !== 'running') return;
    const source = context.createBufferSource(),
      gain = context.createGain();
    source.buffer = samples[name];
    source.playbackRate.value = rate;
    source.connect(gain);
    gain.gain.value = vol;
    gain.connect(context.destination);
    source.start();
  }
  return {
    enable,
    play,
    toggle() {
      enable();
      muted = !muted;
      return muted;
    },
  };
}
