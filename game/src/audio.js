// All sound is synthesised with WebAudio: no audio files, no network. A tiny original
// banjo-ish pluck loop plays while running, and short blips mark jumps, corn, stumbles,
// the farmer's search and lunge, hiding, stage changes and the escape fanfare. Audio
// starts only after the first user gesture (browser rule).
const NOTE = {
  C4: 261.63, D4: 293.66, E4: 329.63, G4: 392.0, A4: 440.0, C5: 523.25,
  D5: 587.33, E5: 659.25, G5: 783.99, A5: 880.0, E3: 164.81, G3: 196.0,
  B3: 246.94, F4: 349.23,
};

/** An original 8-bar plucky melody (C major pentatonic), one note per beat, looped. */
const MELODY = [
  'E4', 'G4', 'A4', 'G4', 'E4', 'D4', 'E4', 'C4',
  'E4', 'G4', 'A5', 'G5', 'E5', 'D5', 'C5', 'A4',
  'G4', 'A4', 'C5', 'A4', 'G4', 'E4', 'D4', 'E4',
  'C4', 'E4', 'G4', 'E4', 'D4', 'C4', 'D4', 'E3',
];
/** A low root note under each bar: C, F, G, C. */
const BASS = ['C4', 'C4', 'C4', 'C4', 'E4', 'E4', 'E4', 'E4', 'G4', 'G4', 'G4', 'G4', 'C4', 'C4', 'G3', 'C4'];
/** A sneaky two-note figure when the farmer starts searching. */
const SEARCH_NOTES = ['B3', 'G3', 'B3', 'E3'];
/** A rising jingle when a new stage opens. */
const STAGE_NOTES = ['C4', 'E4', 'G4', 'C5'];

export function createAudio() {
  let context = null;
  let master = null;
  let musicGain = null;
  let muted = false;
  let musicTimer = null;
  let beat = 0;

  function ensure() {
    if (context) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.5;
      master.connect(context.destination);
      musicGain = context.createGain();
      musicGain.gain.value = 0.16;
      musicGain.connect(master);
    } catch {
      return false;
    }
    return true;
  }

  function tone(freq, start, duration, type, volume, slideTo) {
    if (!context) return;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + duration + 0.05);
  }

  function pluck(freq, start, volume) {
    if (!context) return;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.32);
    osc.connect(gain);
    gain.connect(musicGain);
    osc.start(start);
    osc.stop(start + 0.4);
  }

  function thud(start) {
    if (!context) return;
    const length = Math.floor(context.sampleRate * 0.18);
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    const gain = context.createGain();
    gain.gain.value = 0.7;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(start);
  }

  function rustle(start) {
    if (!context) return;
    const length = Math.floor(context.sampleRate * 0.22);
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length) * 0.5;
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 2400;
    const gain = context.createGain();
    gain.gain.value = 0.35;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(start);
  }

  function scheduleBeat() {
    if (!context || muted) return;
    const now = context.currentTime + 0.05;
    pluck(NOTE[MELODY[beat % MELODY.length]], now, 0.5);
    pluck(NOTE[BASS[beat % BASS.length]] / 2, now, 0.35);
    beat += 1;
  }

  return {
    get muted() {
      return muted;
    },
    /** Call from any user gesture; resumes the context and starts the music loop. */
    unlock() {
      if (!ensure()) return;
      if (context.state === 'suspended') context.resume().catch(() => {});
      if (!musicTimer) musicTimer = window.setInterval(scheduleBeat, 240);
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    jump() {
      if (!context || muted) return;
      tone(320, context.currentTime, 0.16, 'sine', 0.25, 640);
    },
    gobble() {
      if (!context || muted) return;
      const now = context.currentTime;
      tone(520, now, 0.09, 'square', 0.16, 380);
      tone(460, now + 0.1, 0.09, 'square', 0.16, 340);
      tone(560, now + 0.2, 0.12, 'square', 0.14, 300);
    },
    pickup(combo) {
      if (!context || muted) return;
      const base = 660 + Math.min(combo, 12) * 30;
      tone(base, context.currentTime, 0.12, 'triangle', 0.28, base * 1.5);
    },
    feather() {
      if (!context || muted) return;
      const now = context.currentTime;
      tone(880, now, 0.12, 'sine', 0.25, 1320);
      tone(1320, now + 0.1, 0.18, 'sine', 0.22, 1760);
    },
    stumble() {
      if (!context || muted) return;
      thud(context.currentTime);
      tone(180, context.currentTime, 0.3, 'sawtooth', 0.2, 70);
    },
    /** The farmer stops and looks around: two sneaky low notes. */
    search() {
      if (!context || muted) return;
      const now = context.currentTime;
      SEARCH_NOTES.forEach((name, i) => tone(NOTE[name], now + i * 0.14, 0.14, 'triangle', 0.2));
    },
    /** The farmer lunges: a rising whoosh. */
    lunge() {
      if (!context || muted) return;
      tone(140, context.currentTime, 0.35, 'sawtooth', 0.18, 520);
    },
    /** The turkey ducks into a haystack: a soft rustle. */
    hide() {
      if (!context || muted) return;
      rustle(context.currentTime);
    },
    /** A new stage opens: a rising four-note jingle. */
    stage() {
      if (!context || muted) return;
      const now = context.currentTime;
      STAGE_NOTES.forEach((name, i) => tone(NOTE[name], now + i * 0.11, 0.2, 'triangle', 0.26));
    },
    /** FEAST RUSH: a quick bright fanfare. */
    rush() {
      if (!context || muted) return;
      const now = context.currentTime;
      ['E5', 'G5', 'A5', 'C5'].forEach((name, i) => tone(NOTE[name], now + i * 0.09, 0.16, 'triangle', 0.26));
    },
    caught() {
      if (!context || muted) return;
      const now = context.currentTime;
      tone(392, now, 0.25, 'sawtooth', 0.22, 370);
      tone(311, now + 0.25, 0.25, 'sawtooth', 0.22, 294);
      tone(233, now + 0.5, 0.5, 'sawtooth', 0.22, 110);
    },
    escaped() {
      if (!context || muted) return;
      const now = context.currentTime;
      const seq = ['C5', 'E5', 'G5', 'C5', 'E5', 'G5', 'A5', 'C5'];
      seq.forEach((name, i) => tone(NOTE[name], now + i * 0.12, 0.22, 'triangle', 0.28));
    },
  };
}
