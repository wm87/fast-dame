import { chooseTurn, type Random } from '../core/ai';
import { isCrowning } from '../core/board';
import { createGame, lastStep, playStep, playTimeout, replay, type GameState } from '../core/game';
import type { Player, Route, Step } from '../core/types';
import { Clock, type ClockListener } from './clock';
import type { GameEvent, Listener } from './events';
import type { Session, Settings } from './session';

export const COMPUTER: Player = 'black';

interface Options {
  readonly random?: Random;
  /** Pause in milliseconds before each step of the computer. */
  readonly computerDelay?: number;
}

/** Connects rules, clock and computer player with the user interface. */
export class GameController {
  #session: Session;
  /** Steps with which the computer finishes its turn. */
  #plan: readonly Step[] = [];
  #timer: ReturnType<typeof setTimeout> | undefined;
  readonly #listeners = new Set<Listener>();
  readonly #clockListeners = new Set<ClockListener>();
  readonly #random: Random;
  readonly #computerDelay: number;
  readonly #clock = new Clock(
    (secondsLeft) => {
      for (const listener of this.#clockListeners) listener(secondsLeft);
    },
    () => {
      this.#advance(playTimeout(this.#session.game), 'timeout');
    },
  );

  constructor(session: Session, { random = Math.random, computerDelay = 800 }: Options = {}) {
    this.#session = session;
    this.#random = random;
    this.#computerDelay = computerDelay;
  }

  get session(): Session {
    return this.#session;
  }

  get isComputerTurn(): boolean {
    const { game, settings } = this.#session;
    return settings.mode === 'computer' && game.current === COMPUTER && game.phase !== 'over';
  }

  get canUndo(): boolean {
    const { phase, turns } = this.#session.game;
    if (this.isComputerTurn || phase === 'over') return false;
    return phase === 'chain' || turns.length >= this.#turnsPerUndo;
  }

  get canRedo(): boolean {
    const { game, undone } = this.#session;
    return !this.isComputerTurn && game.phase === 'move' && undone.length > 0;
  }

  /** Against the computer its reply is taken back as well. */
  get #turnsPerUndo(): number {
    return this.#session.settings.mode === 'computer' ? 2 : 1;
  }

  subscribe(listener: Listener): void {
    this.#listeners.add(listener);
  }

  subscribeClock(listener: ClockListener): void {
    this.#clockListeners.add(listener);
  }

  /** Starts the clock or the computer in a restored game. */
  start(): void {
    this.#restartClock();
    this.#scheduleComputer();
  }

  /** Stops the clock while the board is covered. */
  setPaused(isPaused: boolean): void {
    this.#clock.setPaused(isPaused);
  }

  play(route: Route): void {
    if (!this.isComputerTurn) this.#playStep(route);
  }

  undo(): void {
    if (!this.canUndo) return;
    const { game, undone } = this.#session;
    const isIncomplete = game.phase === 'chain';
    const index = game.turns.length - (isIncomplete ? 1 : this.#turnsPerUndo);
    // An unfinished turn is dropped, it could not be repeated.
    const taken = isIncomplete ? [] : game.turns.slice(index);
    const before = replay(game.turns.slice(0, index));
    this.#update({ game: before, undone: [...taken, ...undone] }, 'undo');
  }

  redo(): void {
    if (!this.canRedo) return;
    const { game, undone } = this.#session;
    const count = this.#turnsPerUndo;
    const after = replay([...game.turns, ...undone.slice(0, count)]);
    this.#update({ game: after, undone: undone.slice(count) }, 'redo');
  }

  newGame(): void {
    this.#plan = [];
    this.#update({ game: createGame(), undone: [] }, 'newGame');
  }

  changeSettings(changes: Partial<Settings>): void {
    // The sound is the only setting that does not affect the current turn.
    const isTurnAffected = Object.keys(changes).some((key) => key !== 'sound');
    if (isTurnAffected) this.#plan = [];
    const settings = { ...this.#session.settings, ...changes };
    this.#update({ settings }, 'settings', isTurnAffected);
  }

  #update(changes: Partial<Session>, event: GameEvent, restartsClock = true): void {
    this.#session = { ...this.#session, ...changes };
    for (const listener of this.#listeners) listener(this.#session, event);
    if (restartsClock) this.#restartClock();
    this.#scheduleComputer();
  }

  #playStep(route: Route): void {
    const { game: before } = this.#session;
    const game = playStep(before, route);
    const event = lastStep(game)?.capture === null ? 'move' : 'capture';
    this.#advance(game, isCrowning(before.board, route) ? 'king' : event);
  }

  #advance(game: GameState, event: GameEvent): void {
    if (!game.result) {
      // All captures of a chain share the time of one turn.
      this.#update({ game, undone: [] }, event, game.phase !== 'chain');
      return;
    }
    const { winner } = game.result;
    const score = { ...this.#session.score };
    if (winner) score[winner] += 1;
    this.#update({ game, score, undone: [] }, winner ? 'win' : 'draw');
  }

  /** Only people are timed, and not before the first turn is played. */
  #restartClock(): void {
    const { game, settings } = this.#session;
    const isRunning = game.turns.length > 0 && game.phase !== 'over' && !this.isComputerTurn;
    this.#clock.restart(isRunning && settings.timeLimit > 0 ? settings.timeLimit : null);
  }

  #scheduleComputer(): void {
    clearTimeout(this.#timer);
    if (!this.isComputerTurn) return;
    this.#timer = setTimeout(() => {
      this.#computerStep();
    }, this.#computerDelay);
  }

  #computerStep(): void {
    const { game, settings } = this.#session;
    if (this.#plan.length === 0) {
      this.#plan = chooseTurn(game, settings.difficulty, this.#random);
    }
    const [next, ...rest] = this.#plan;
    if (!next) return;
    this.#plan = rest;
    this.#playStep(next);
  }
}
