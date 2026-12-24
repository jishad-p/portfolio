// The soundscape. Nothing is downloaded: every sound is generated in the browser with the Web Audio API.
//
// Three layers, all quiet and slow on purpose:
//   a drone   an open chord whose voices swell and fade on their own long cycles, so it never loops;
//   air       a thread of filtered noise, like wind in a cave, that rises a little while scrolling;
//   chimes    soft glass notes for events (pointing at something, arriving somewhere).
//
// Browsers only allow sound after a click or key press, so nothing here starts by itself.

/** Overall loudness, 0 to 1. Kept low: this is background, not music. */
const MASTER_LEVEL = 0.5;

/** The drone: D with its fifth and ninth, spread over three octaves. Frequency in hertz, level, seconds per breath. */
const DRONE = [
  { frequency: 73.42, level: 0.2, breath: 23 },
  { frequency: 110.0, level: 0.16, breath: 17 },
  { frequency: 146.83, level: 0.11, breath: 29 },
  { frequency: 164.81, level: 0.07, breath: 19 },
  { frequency: 220.0, level: 0.07, breath: 13 },
  { frequency: 293.66, level: 0.045, breath: 31 },
  { frequency: 329.63, level: 0.03, breath: 11 },
];

/** Chime notes: D major pentatonic, so any two of them sound right together and over the drone. */
const CHIME_NOTES = [587.33, 659.25, 739.99, 880.0, 987.77, 1174.66];
/** Arrival notes, an octave lower, for moving between zones. */
const ARRIVAL_NOTES = [293.66, 329.63, 369.99, 440.0, 493.88];

type AnyContext = AudioContext | OfflineAudioContext;

export type Soundscape = {
  context: AnyContext;
  master: GainNode;
  droneFilter: BiquadFilterNode;
  air: GainNode;
  /** Chimes go here: mostly into the reverb, so they sound far off. */
  events: GainNode;
};

/** A reverb tail made from decaying noise: long, dark and wide, like a large cold room. */
function createTail(context: AnyContext, seconds: number) {
  const length = Math.floor(context.sampleRate * seconds);
  const tail = context.createBuffer(2, length, context.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const samples = tail.getChannelData(channel);
    let previous = 0;
    for (let i = 0; i < length; i++) {
      const decay = (1 - i / length) ** 3.2;
      // A one-pole low-pass on the noise takes the hiss off the tail.
      previous += 0.3 * (Math.random() * 2 - 1 - previous);
      samples[i] = previous * decay;
    }
  }
  return tail;
}

function createNoise(context: AnyContext, seconds: number) {
  const noise = context.createBuffer(1, Math.floor(context.sampleRate * seconds), context.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  return noise;
}

/** Builds the whole graph on any audio context. Takes an offline context too, which is how its levels are tested. */
export function createSoundscape(context: AnyContext): Soundscape {
  const now = context.currentTime;

  // Output: master volume, then a gentle limiter so stacked chimes can never clip.
  const master = context.createGain();
  master.gain.value = 0;
  const limiter = context.createDynamicsCompressor();
  limiter.threshold.value = -16;
  limiter.ratio.value = 4;
  limiter.attack.value = 0.02;
  limiter.release.value = 0.5;
  master.connect(limiter).connect(context.destination);

  const reverb = context.createConvolver();
  reverb.buffer = createTail(context, 4.5);
  const wet = context.createGain();
  wet.gain.value = 0.7;
  reverb.connect(wet).connect(master);

  // Drone. Each voice is two oscillators a few cents apart, which makes it shimmer slowly, and
  // each breathes on its own cycle, so the chord keeps changing weight without ever repeating.
  const droneFilter = context.createBiquadFilter();
  droneFilter.type = 'lowpass';
  droneFilter.frequency.value = 480;
  droneFilter.Q.value = 0.3;
  const droneLevel = context.createGain();
  droneLevel.gain.value = 0.75;
  droneFilter.connect(droneLevel);
  droneLevel.connect(master);
  droneLevel.connect(reverb);

  DRONE.forEach((voice, index) => {
    const level = context.createGain();
    level.gain.value = voice.level * 0.6;
    level.connect(droneFilter);

    const breath = context.createOscillator();
    breath.frequency.value = 1 / voice.breath;
    const depth = context.createGain();
    depth.gain.value = voice.level * 0.4;
    breath.connect(depth).connect(level.gain);
    breath.start(now);

    for (const cents of [-(3 + index), 3 + index]) {
      const oscillator = context.createOscillator();
      // Sines for the low voices; triangles higher up, which small speakers can still reproduce.
      oscillator.type = voice.frequency < 140 ? 'sine' : 'triangle';
      oscillator.frequency.value = voice.frequency;
      oscillator.detune.value = cents;
      const half = context.createGain();
      half.gain.value = 0.5;
      oscillator.connect(half).connect(level);
      oscillator.start(now);
    }
  });

  // Air.
  const noise = context.createBufferSource();
  noise.buffer = createNoise(context, 3);
  noise.loop = true;
  const band = context.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = 620;
  band.Q.value = 0.5;
  const air = context.createGain();
  air.gain.value = 0.012;
  noise.connect(band).connect(air);
  air.connect(reverb);
  air.connect(master);
  noise.start(now);

  // Events.
  const events = context.createGain();
  events.gain.value = 1;
  const eventsDry = context.createGain();
  eventsDry.gain.value = 0.35;
  events.connect(eventsDry).connect(master);
  events.connect(reverb);

  return { context, master, droneFilter, air, events };
}

/** One struck note: a fast, soft attack and a long decay, with two faint overtones for a glassy edge. */
export function strike(scape: Soundscape, frequency: number, level: number, attack: number, decay: number) {
  const { context } = scape;
  const now = context.currentTime;
  const envelope = context.createGain();
  envelope.gain.setValueAtTime(0.0001, now);
  envelope.gain.exponentialRampToValueAtTime(level, now + attack);
  envelope.gain.exponentialRampToValueAtTime(0.0001, now + attack + decay);
  envelope.connect(scape.events);

  for (const [ratio, share] of [
    [1, 1],
    [2.01, 0.22],
    [3.02, 0.07],
  ]) {
    const oscillator = context.createOscillator();
    oscillator.frequency.value = frequency * ratio;
    const part = context.createGain();
    part.gain.value = share;
    oscillator.connect(part).connect(envelope);
    oscillator.start(now);
    oscillator.stop(now + attack + decay + 0.1);
  }
}

/* The one soundscape the page uses ------------------------------------------------------------ */

let scape: Soundscape | null = null;
let enabled = false;
let lastChime = 0;
let lastArrival = 0;

const live = () => (enabled && scape ? scape : null);

/** A steady number from a string, so the same thing always rings the same note. */
function noteFor(key: string) {
  let hash = 0;
  for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  return hash;
}

export const sound = {
  /** Start, or resume. Must be called from a click or key press, or the browser will refuse. */
  async enable() {
    enabled = true;
    if (!scape) {
      const Context = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Context) return;
      scape = createSoundscape(new Context());
    }
    const context = scape.context as AudioContext;
    await context.resume();
    // A slow fade in: roughly four seconds to full level.
    scape.master.gain.cancelScheduledValues(context.currentTime);
    scape.master.gain.setTargetAtTime(MASTER_LEVEL, context.currentTime, 1.3);
  },

  /** Fade out and let the audio hardware sleep. */
  disable() {
    enabled = false;
    this.rest();
  },

  /** Fade out without forgetting the visitor's choice. Used while the tab is hidden. */
  rest() {
    if (!scape) return;
    const context = scape.context as AudioContext;
    scape.master.gain.cancelScheduledValues(context.currentTime);
    scape.master.gain.setTargetAtTime(0, context.currentTime, 0.25);
    window.setTimeout(() => {
      if ((!enabled || document.hidden) && context.state === 'running') void context.suspend();
    }, 1500);
  },

  /** Come back after `rest`, if the visitor had sound on. */
  wake() {
    if (enabled) void this.enable();
  },

  /** A soft glass note. Pass a key (an id) for a steady note per thing, or a number to pick the step. */
  chime(key: string | number, level = 1) {
    const now = performance.now();
    const current = live();
    if (!current || now - lastChime < 180) return;
    lastChime = now;
    const step = typeof key === 'number' ? key : noteFor(key);
    strike(current, CHIME_NOTES[step % CHIME_NOTES.length], 0.12 * level, 0.012, 2.4);
  },

  /** A slower, lower pair of notes for arriving in a new zone. */
  arrive(step: number) {
    const now = performance.now();
    const current = live();
    if (!current || now - lastArrival < 1400) return;
    lastArrival = now;
    const root = ARRIVAL_NOTES[step % ARRIVAL_NOTES.length];
    strike(current, root, 0.09, 0.5, 4);
    strike(current, root * 1.5, 0.045, 0.7, 4);
  },

  /** How fast the page is moving, 0 to 1. Opens the drone up a little and raises the air. */
  motion(amount: number) {
    const current = live();
    if (!current) return;
    const now = current.context.currentTime;
    current.droneFilter.frequency.setTargetAtTime(480 + amount * 900, now, 0.4);
    current.air.gain.setTargetAtTime(0.012 + amount * 0.03, now, 0.5);
  },
};
