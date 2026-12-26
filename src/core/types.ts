export type Player = 'red' | 'black';

export interface Piece {
  readonly owner: Player;
  readonly isKing: boolean;
}

/** Immutable position of the 32 dark squares, row by row from b8 to g1. */
export type Board = readonly (Piece | null)[];

export interface Route {
  readonly from: number;
  readonly to: number;
}

/** A single step. A capture jumps over the square `capture`. */
export interface Step extends Route {
  readonly capture: number | null;
}

/** Everything a player does before the opponent may move. */
export interface Turn {
  readonly steps: readonly Step[];
  /** The time ran out before the turn was complete. */
  readonly isTimeout: boolean;
}

export type ResultKind = 'captured' | 'blocked' | 'repetition' | 'quiet';

export interface GameResult {
  /** Null for a draw. */
  readonly winner: Player | null;
  readonly kind: ResultKind;
}
