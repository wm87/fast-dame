import type { GameEvent } from '../app/events';

/** Everything that can be heard; `tick` counts down the last seconds. */
export type Sound = GameEvent | 'tick';

interface Tone {
  readonly frequency: number;
  readonly start: number;
  readonly duration: number;
  readonly type?: OscillatorType;
}

const TONES: Readonly<Partial<Record<Sound, readonly Tone[]>>> = {
  move: [{ frequency: 320, start: 0, duration: 0.07, type: 'triangle' }],
  capture: [
    { frequency: 200, start: 0, duration: 0.09, type: 'square' },
    { frequency: 120, start: 0.08, duration: 0.14, type: 'square' },
  ],
  king: [
    { frequency: 520, start: 0, duration: 0.08 },
    { frequency: 660, start: 0.07, duration: 0.08 },
    { frequency: 780, start: 0.14, duration: 0.14 },
  ],
  tick: [{ frequency: 880, start: 0, duration: 0.05 }],
  timeout: [
    { frequency: 330, start: 0, duration: 0.16, type: 'triangle' },
    { frequency: 220, start: 0.15, duration: 0.3, type: 'triangle' },
  ],
  win: [523, 659, 784, 1047].map((frequency, index) => ({
    frequency,
    start: index * 0.14,
    duration: 0.3,
  })),
  draw: [
    { frequency: 440, start: 0, duration: 0.2 },
    { frequency: 370, start: 0.18, duration: 0.3 },
  ],
};

const VOLUME = 0.12;
let context: AudioContext | undefined;

/** Plays a synthesised sound effect after a delay in seconds. */
export function playSound(sound: Sound, delay = 0): void {
  const tones = TONES[sound];
  if (!tones) return;

  context ??= new AudioContext();
  // Browsers keep audio suspended until the first user interaction.
  if (context.state === 'suspended') void context.resume();

  for (const { frequency, start, duration, type = 'sine' } of tones) {
    const begin = context.currentTime + delay + start;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(VOLUME, begin);
    gain.gain.exponentialRampToValueAtTime(0.001, begin + duration);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(begin);
    oscillator.stop(begin + duration);
  }
}
