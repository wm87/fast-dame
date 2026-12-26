import type { Random } from '../src/core/ai';
import { KINGS, MEN, SQUARE_COUNT, SQUARE_NAMES } from '../src/core/board';
import { createGame, type GameState } from '../src/core/game';
import type { Board, Piece, Player, Route, Step, Turn } from '../src/core/types';

/** Names of the occupied squares, separated by spaces. Capital letters are kings. */
type BoardSetup = Partial<Record<Player, string>>;

/** Index of a square such as "c3". */
export function at(name: string): number {
  const index = SQUARE_NAMES.indexOf(name.toLowerCase());
  if (index < 0) throw new Error(`Unknown square ${name}`);
  return index;
}

export function route(from: string, to: string): Route {
  return { from: at(from), to: at(to) };
}

export function slide(from: string, to: string): Step {
  return { ...route(from, to), capture: null };
}

export function jump(from: string, over: string, to: string): Step {
  return { ...route(from, to), capture: at(over) };
}

export function turn(...steps: Step[]): Turn {
  return { steps, isTimeout: false };
}

export function makeBoard(setup: BoardSetup): Board {
  const board = new Array<Piece | null>(SQUARE_COUNT).fill(null);
  for (const player of ['red', 'black'] as const) {
    for (const name of (setup[player] ?? '').split(' ').filter(Boolean)) {
      board[at(name)] = name === name.toLowerCase() ? MEN[player] : KINGS[player];
    }
  }
  return board;
}

export function makeGame(setup: BoardSetup, current: Player = 'red'): GameState {
  return { ...createGame(), board: makeBoard(setup), current };
}

/** Deterministic random numbers (mulberry32) for reproducible games. */
export function seededRandom(seed: number): Random {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 2 ** 32;
  };
}
