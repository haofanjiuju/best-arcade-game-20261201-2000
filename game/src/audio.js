// Tiny synthesised sound effects: no audio files, no network. Every sound is a
// short oscillator envelope built on the first user gesture, so the page stays
// silent (and error-free) until the player interacts.

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  function tone(freqStart, freqEnd, duration, type, volume) {
    const ctx = ensure();
    if (!ctx || muted || ctx.state === 'suspended') return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const now = ctx.currentTime;
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), now + duration);
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // A sound that cannot play is never a reason the game stops.
    }
  }

  return {
    unlock() {
      const ctx = ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    pickup(combo) {
      tone(660 + combo * 60, 990 + combo * 60, 0.09, 'sine', 0.12);
    },
    moth() {
      tone(520, 1560, 0.16, 'triangle', 0.14);
      tone(1040, 2080, 0.12, 'sine', 0.08);
    },
    jump() {
      tone(280, 620, 0.14, 'triangle', 0.1);
    },
    hit() {
      tone(160, 48, 0.3, 'square', 0.16);
    },
    nearMiss() {
      tone(1200, 1800, 0.07, 'sine', 0.07);
    },
    wave() {
      tone(523, 523, 0.1, 'sine', 0.12);
      setTimeout(() => tone(784, 784, 0.14, 'sine', 0.12), 90);
    },
    over() {
      tone(392, 392, 0.16, 'triangle', 0.12);
      setTimeout(() => tone(311, 311, 0.18, 'triangle', 0.12), 140);
      setTimeout(() => tone(233, 180, 0.3, 'triangle', 0.12), 300);
    },
  };
}
