import type { Difficulty } from '../core/ai';
import { createGame, type GameState } from '../core/game';
import type { Player, Turn } from '../core/types';

export type Mode = 'computer' | 'local';

/** Seconds per turn; 0 switches the clock off. */
export const TIME_LIMITS = [0, 30, 60] as const;
export type TimeLimit = (typeof TIME_LIMITS)[number];

export interface Settings {
  readonly mode: Mode;
  readonly difficulty: Difficulty;
  readonly timeLimit: TimeLimit;
  readonly sound: boolean;
}

export interface Session {
  readonly game: GameState;
  readonly settings: Settings;
  /** Games won. */
  readonly score: Readonly<Record<Player, number>>;
  /** Turns that were taken back, in playing order. */
  readonly undone: readonly Turn[];
}

export function createSession(): Session {
  return {
    game: createGame(),
    settings: { mode: 'computer', difficulty: 'medium', timeLimit: 60, sound: true },
    score: { red: 0, black: 0 },
    undone: [],
  };
}
