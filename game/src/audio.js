// Every sound in the game, synthesized with WebAudio — no audio files, no network.
// Short effects are small oscillator/noise envelopes; the music is a cheerful
// folk loop scheduled a bar ahead so it keeps time without drifting.
const MELODY = [
  // [midi note, beats] — a bright autumn jig in C major, two bars that loop.
  [72, 0.5], [76, 0.5], [79, 0.5], [76, 0.5], [81, 1], [79, 0.5], [76, 0.5],
  [74, 0.5], [76, 0.5], [72, 1], [67, 1], [72, 0.5], [74, 0.5],
  [76, 0.5], [79, 0.5], [76, 0.5], [74, 1], [72, 1], [74, 0.5], [76, 0.5],
  [79, 1], [81, 1], [79, 0.5], [76, 0.5], [74, 1], [72, 2],
];
const BASS = [48, 55, 48, 55, 53, 55, 48, 55];
const BEAT = 0.21;

function midiToFrequency(midi) {
  return 440 * 2 ** ((midi - 69) / 12);
}

export function createAudio(muted) {
  let context = null;
  let master = null;
  let musicGain = null;
  let mutedNow = muted;
  let musicTimer = null;
  let melodyCursor = 0;
  let bassCursor = 0;
  let melodyIndex = 0;
  let bassIndex = 0;

  function ensureContext() {
    if (context) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = mutedNow ? 0 : 0.5;
      master.connect(context.destination);
      musicGain = context.createGain();
      musicGain.gain.value = 0.16;
      musicGain.connect(master);
    } catch {
      return false;
    }
    return true;
  }

  function resume() {
    if (ensureContext() && context.state === 'suspended') context.resume().catch(() => {});
  }

  function tone({ frequency, endFrequency, type, duration, volume, when = 0, destination }) {
    if (!ensureContext()) return;
    const start = context.currentTime + when;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (endFrequency) oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), start + duration);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    oscillator.connect(gain);
    gain.connect(destination || master);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.05);
  }

  function noise({ duration, volume, when = 0, lowpass = 1200 }) {
    if (!ensureContext()) return;
    const start = context.currentTime + when;
    const length = Math.max(1, Math.floor(context.sampleRate * duration));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < length; index += 1) data[index] = (Math.random() * 2 - 1) * (1 - index / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(start);
  }

  function scheduleMusic() {
    if (!ensureContext()) return;
    const ahead = context.currentTime + 0.4;
    while (melodyCursor < ahead) {
      const [note, beats] = MELODY[melodyIndex];
      const duration = beats * BEAT;
      tone({ frequency: midiToFrequency(note), type: 'triangle', duration: duration * 0.92, volume: 0.5, when: Math.max(0, melodyCursor - context.currentTime), destination: musicGain });
      melodyIndex = (melodyIndex + 1) % MELODY.length;
      melodyCursor += duration;
    }
    while (bassCursor < ahead) {
      tone({ frequency: midiToFrequency(BASS[bassIndex % BASS.length]), type: 'sine', duration: BEAT * 1.8, volume: 0.55, when: Math.max(0, bassCursor - context.currentTime), destination: musicGain });
      bassIndex += 1;
      bassCursor += BEAT * 2;
    }
  }

  function startMusic() {
    if (!ensureContext() || musicTimer !== null) return;
    melodyCursor = context.currentTime + 0.1;
    bassCursor = context.currentTime + 0.1;
    melodyIndex = 0;
    bassIndex = 0;
    musicTimer = window.setInterval(scheduleMusic, 120);
  }

  function stopMusic() {
    if (musicTimer !== null) {
      window.clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  return {
    unlock() {
      resume();
    },
    setMuted(value) {
      mutedNow = value;
      if (master) master.gain.value = value ? 0 : 0.5;
    },
    isMuted() {
      return mutedNow;
    },
    startMusic,
    stopMusic,
    gobble() {
      resume();
      // A turkey gobble: a quick run of descending clucks.
      for (let index = 0; index < 6; index += 1) {
        tone({ frequency: 320 - index * 28, endFrequency: 180 - index * 12, type: 'square', duration: 0.09, volume: 0.16, when: index * 0.075 });
      }
    },
    jump() {
      tone({ frequency: 280, endFrequency: 640, type: 'sine', duration: 0.16, volume: 0.22 });
    },
    slide() {
      noise({ duration: 0.14, volume: 0.1, lowpass: 900 });
    },
    pickup() {
      tone({ frequency: 880, type: 'sine', duration: 0.09, volume: 0.2 });
      tone({ frequency: 1318, type: 'sine', duration: 0.12, volume: 0.18, when: 0.07 });
    },
    feather() {
      [1046, 1318, 1568, 2093].forEach((frequency, index) => {
        tone({ frequency, type: 'triangle', duration: 0.16, volume: 0.18, when: index * 0.07 });
      });
    },
    stumble() {
      noise({ duration: 0.18, volume: 0.22, lowpass: 700 });
      tone({ frequency: 160, endFrequency: 70, type: 'sawtooth', duration: 0.2, volume: 0.16 });
    },
    hit() {
      noise({ duration: 0.25, volume: 0.3, lowpass: 500 });
      tone({ frequency: 110, endFrequency: 45, type: 'sawtooth', duration: 0.3, volume: 0.24 });
    },
    spotted() {
      tone({ frequency: 660, type: 'square', duration: 0.14, volume: 0.16 });
      tone({ frequency: 880, type: 'square', duration: 0.14, volume: 0.16, when: 0.16 });
      tone({ frequency: 660, type: 'square', duration: 0.14, volume: 0.16, when: 0.32 });
    },
    caught() {
      [392, 370, 349, 330].forEach((frequency, index) => {
        tone({ frequency, type: 'sawtooth', duration: 0.34, volume: 0.16, when: index * 0.3 });
      });
    },
    stageClear() {
      [523, 659, 784, 1046].forEach((frequency, index) => {
        tone({ frequency, type: 'triangle', duration: 0.2, volume: 0.2, when: index * 0.09 });
      });
    },
    escaped() {
      [523, 659, 784, 1046, 784, 1046, 1318].forEach((frequency, index) => {
        tone({ frequency, type: 'triangle', duration: 0.24, volume: 0.2, when: index * 0.11 });
      });
    },
    steam() {
      noise({ duration: 0.5, volume: 0.14, lowpass: 2400 });
    },
  };
}
