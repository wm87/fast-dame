/** Receives the seconds left, or null while no time is measured. */
export type ClockListener = (secondsLeft: number | null) => void;

/** Counts down the time for a turn. */
export class Clock {
  readonly #onChange: ClockListener;
  readonly #onExpire: () => void;
  #secondsLeft: number | null = null;
  #isPaused = false;
  #timer: ReturnType<typeof setInterval> | undefined;

  constructor(onChange: ClockListener, onExpire: () => void) {
    this.#onChange = onChange;
    this.#onExpire = onExpire;
  }

  /** Starts again with the given time; null stops the clock. */
  restart(seconds: number | null): void {
    this.#secondsLeft = seconds;
    this.#run();
    this.#onChange(seconds);
  }

  setPaused(isPaused: boolean): void {
    if (isPaused === this.#isPaused) return;
    this.#isPaused = isPaused;
    this.#run();
  }

  #run(): void {
    clearInterval(this.#timer);
    if (this.#secondsLeft === null || this.#isPaused) return;
    this.#timer = setInterval(() => {
      this.#tick();
    }, 1000);
  }

  #tick(): void {
    if (this.#secondsLeft === null) return;
    this.#secondsLeft -= 1;
    this.#onChange(this.#secondsLeft);
    if (this.#secondsLeft > 0) return;
    clearInterval(this.#timer);
    this.#onExpire();
  }
}
