// WebAudio sound effects, all synthesized — no audio files, no network.
// The context is created lazily on the first user gesture (browsers require
// one); every effect is a short oscillator blip with an envelope. In the
// screenshot scenes no gesture ever happens, so the game stays silent there.

export function createAudio() {
  let ctx = null;
  let master = null;

  function ensure() {
    if (ctx !== null) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.16;
      master.connect(ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, dur, type, slideTo, delay) {
    if (!ensure()) return;
    const t0 = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0.9, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  return {
    /** Call from any key/pointer handler so later effects can sound. */
    unlock() {
      ensure();
    },
    gobble() {
      // A turkey gobble: three fast descending chirps.
      tone(880, 0.09, 'square', 520, 0);
      tone(820, 0.09, 'square', 470, 0.1);
      tone(760, 0.14, 'square', 380, 0.2);
    },
    jump() {
      tone(300, 0.16, 'sine', 640, 0);
    },
    corn() {
      tone(990, 0.08, 'triangle', 1320, 0);
      tone(1320, 0.1, 'triangle', 1760, 0.07);
    },
    hit() {
      tone(220, 0.25, 'sawtooth', 90, 0);
      tone(440, 0.12, 'square', 440, 0.02);
    },
    alarm() {
      tone(660, 0.12, 'square', 660, 0);
      tone(660, 0.12, 'square', 660, 0.16);
    },
    step() {
      tone(140, 0.05, 'triangle', 90, 0);
    },
    stageClear() {
      tone(523, 0.12, 'triangle', 523, 0);
      tone(659, 0.12, 'triangle', 659, 0.12);
      tone(784, 0.22, 'triangle', 784, 0.24);
    },
    win() {
      tone(523, 0.14, 'triangle', 523, 0);
      tone(659, 0.14, 'triangle', 659, 0.14);
      tone(784, 0.14, 'triangle', 784, 0.28);
      tone(1047, 0.34, 'triangle', 1047, 0.42);
    },
    lose() {
      tone(392, 0.2, 'sawtooth', 392, 0);
      tone(330, 0.2, 'sawtooth', 330, 0.2);
      tone(262, 0.4, 'sawtooth', 196, 0.4);
    },
  };
}
