import type { Board, Piece, Player, Route, Step } from './types';

export const SIZE = 8;
export const SQUARE_COUNT = 32;
export const PIECES_PER_PLAYER = 12;

/** Diagonal direction seen from a square. */
interface Ray {
  /** The player whose men may move in this direction. */
  readonly forwardOf: Player;
  readonly next: number;
  /** Square behind the next one, on which a capture ends. */
  readonly beyond: number | null;
}

export const MEN: Readonly<Record<Player, Piece>> = {
  red: { owner: 'red', isKing: false },
  black: { owner: 'black', isKing: false },
};

export const KINGS: Readonly<Record<Player, Piece>> = {
  red: { owner: 'red', isKing: true },
  black: { owner: 'black', isKing: true },
};

const SQUARES = Array.from({ length: SQUARE_COUNT }, (_, square) => square);

/** Position in the grid of 8 by 8 squares, counted from the upper left. */
export function gridPosition(square: number): readonly [column: number, row: number] {
  const row = Math.floor(square / 4);
  return [(square % 4) * 2 + ((row + 1) % 2), row];
}

/** Dark square at a grid position, or null for light squares and off the board. */
export function squareAt(column: number, row: number): number | null {
  const isOnBoard = column >= 0 && column < SIZE && row >= 0 && row < SIZE;
  return isOnBoard && (column + row) % 2 === 1 ? row * 4 + Math.floor(column / 2) : null;
}

/** Columns a to h run from left to right, rows 1 to 8 from bottom to top. */
export const SQUARE_NAMES: readonly string[] = SQUARES.map((square) => {
  const [column, row] = gridPosition(square);
  return `${'abcdefgh'.charAt(column)}${SIZE - row}`;
});

const DIRECTIONS = [
  { forwardOf: 'red', down: -1, right: -1 },
  { forwardOf: 'red', down: -1, right: 1 },
  { forwardOf: 'black', down: 1, right: -1 },
  { forwardOf: 'black', down: 1, right: 1 },
] as const;

const RAYS = SQUARES.map((square) => {
  const [column, row] = gridPosition(square);
  return DIRECTIONS.flatMap(({ forwardOf, down, right }): Ray[] => {
    const next = squareAt(column + right, row + down);
    const beyond = squareAt(column + 2 * right, row + 2 * down);
    return next === null ? [] : [{ forwardOf, next, beyond }];
  });
});

export function raysFrom(square: number): readonly Ray[] {
  return RAYS[square] ?? [];
}

export function opponentOf(player: Player): Player {
  return player === 'red' ? 'black' : 'red';
}

/** Black starts in the upper three rows, red in the lower three. */
export function createInitialBoard(): Board {
  return SQUARES.map((square) => {
    if (square < PIECES_PER_PLAYER) return MEN.black;
    return square >= SQUARE_COUNT - PIECES_PER_PLAYER ? MEN.red : null;
  });
}

export function countPieces(board: Board, player: Player): number {
  let count = 0;
  for (const piece of board) if (piece?.owner === player) count += 1;
  return count;
}

export function countKings(board: Board, player: Player): number {
  let count = 0;
  for (const piece of board) if (piece?.isKing && piece.owner === player) count += 1;
  return count;
}

/** Whether a man reaches the opponent's home row and becomes a king. */
export function isCrowning(board: Board, { from, to }: Route): boolean {
  const piece = board[from];
  if (!piece || piece.isKing) return false;
  return piece.owner === 'red' ? to < 4 : to >= SQUARE_COUNT - 4;
}

/** Applies a step without checking its legality. */
export function applyStep(board: Board, step: Step): Board {
  const { from, to, capture } = step;
  const piece = board[from] ?? null;
  const next = [...board];
  next[from] = null;
  if (capture !== null) next[capture] = null;
  next[to] = piece && isCrowning(board, step) ? KINGS[piece.owner] : piece;
  return next;
}

function pieceKey(piece: Piece | null): string {
  if (!piece) return '-';
  const letter = piece.owner.charAt(0);
  return piece.isKing ? letter.toUpperCase() : letter;
}

/** Identifies a position with the player to move, for detecting repetitions. */
export function positionKey(board: Board, player: Player): string {
  return `${board.map(pieceKey).join('')}|${player}`;
}
