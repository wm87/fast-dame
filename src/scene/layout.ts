import { gridPosition, PIECES_PER_PLAYER, SIZE, SQUARE_COUNT, squareAt } from '../core/board';
import type { Board, Player } from '../core/types';

/** Centre of a piece in the scene; upright pieces stand on their edge. */
export interface Pose {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly upright: boolean;
}

export const FRAME_TOP = 0.5;
export const TILE_TOP = 0.07;
export const FIELD_SIZE = 5.9;
export const TRAY_X = 7.45;
export const PIECE_RADIUS = 0.55;
export const PIECE_HEIGHT = 0.3;
/** Distance between the centres of two neighbouring squares. */
export const SPACING = 1.45;

const TRAY_END = 5.45;
const TRAY_STEP = PIECE_HEIGHT + 0.04;

/** Centre of a column or row, counted from the upper left. */
export function centreOf(index: number): number {
  return (index - (SIZE - 1) / 2) * SPACING;
}

/** Centre of a square as x and z. */
export function squareCentre(square: number): readonly [x: number, z: number] {
  const [column, row] = gridPosition(square);
  return [centreOf(column), centreOf(row)];
}

/** Dark square at a position on the board, or null if there is none. */
export function squareNear(x: number, z: number): number | null {
  return squareAt(Math.floor(x / SPACING + SIZE / 2), Math.floor(z / SPACING + SIZE / 2));
}

/**
 * A place is a square or, from `SQUARE_COUNT` on, a slot in the tray for
 * captured pieces. Red collects in the left tray, black in the right one.
 */
export function poseOf(player: Player, place: number): Pose {
  if (place < SQUARE_COUNT) {
    const [x, z] = squareCentre(place);
    return { x, y: TILE_TOP + PIECE_HEIGHT / 2, z, upright: false };
  }
  const side = player === 'black' ? -1 : 1;
  const z = TRAY_END - (place - SQUARE_COUNT) * TRAY_STEP;
  return { x: side * TRAY_X, y: PIECE_RADIUS + 0.03, z: -side * z, upright: true };
}

/** Places of all twelve pieces of a player. */
export function placesOf(board: Board, player: Player): number[] {
  const squares = board.flatMap((piece, square) => (piece?.owner === player ? [square] : []));
  const captured = PIECES_PER_PLAYER - squares.length;
  return [...squares, ...Array.from({ length: captured }, (_, slot) => SQUARE_COUNT + slot)];
}

/**
 * Assigns the pieces of a player to their places on a new board. Pieces that
 * can stay do so, all others go to the nearest place that is still open.
 */
export function reassign(places: readonly number[], player: Player, board: Board): number[] {
  const goals = placesOf(board, player);
  const open = goals.filter((goal) => !places.includes(goal));
  const next = [...places];

  const distance = (from: number, to: number): number => {
    const [start, end] = [poseOf(player, from), poseOf(player, to)];
    return Math.hypot(start.x - end.x, start.z - end.z);
  };
  // Pieces on the board choose first, so that captured ones fill the gaps.
  const movers = [...places.entries()]
    .filter(([, place]) => !goals.includes(place))
    .sort(([, a], [, b]) => a - b);
  for (const [index, place] of movers) {
    const [nearest] = open.sort((a, b) => distance(place, a) - distance(place, b));
    if (nearest === undefined) break;
    open.shift();
    next[index] = nearest;
  }
  return next;
}
