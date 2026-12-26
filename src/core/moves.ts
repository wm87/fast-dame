import { applyStep, raysFrom } from './board';
import type { Board, Player, Step } from './types';

/** A complete turn together with the position it leads to. */
export interface Outcome {
  readonly steps: readonly Step[];
  readonly board: Board;
}

/** Captures of the piece on a square. Men only capture forwards. */
export function jumpsFrom(board: Board, from: number): Step[] {
  const piece = board[from];
  const jumps: Step[] = [];
  if (!piece) return jumps;
  for (const { forwardOf, next, beyond } of raysFrom(from)) {
    if (beyond === null || (!piece.isKing && forwardOf !== piece.owner)) continue;
    const victim = board[next];
    if (!victim || victim.owner === piece.owner || board[beyond]) continue;
    jumps.push({ from, to: beyond, capture: next });
  }
  return jumps;
}

function slidesFrom(board: Board, from: number): Step[] {
  const piece = board[from];
  const slides: Step[] = [];
  if (!piece) return slides;
  for (const { forwardOf, next } of raysFrom(from)) {
    if (!piece.isKing && forwardOf !== piece.owner) continue;
    if (!board[next]) slides.push({ from, to: next, capture: null });
  }
  return slides;
}

/** First steps of a turn. Capturing is compulsory whenever it is possible. */
export function legalSteps(board: Board, player: Player): Step[] {
  const jumps: Step[] = [];
  const slides: Step[] = [];
  board.forEach((piece, square) => {
    if (piece?.owner !== player) return;
    jumps.push(...jumpsFrom(board, square));
    if (jumps.length === 0) slides.push(...slidesFrom(board, square));
  });
  return jumps.length > 0 ? jumps : slides;
}

function continueTurn(board: Board, previous: readonly Step[], step: Step): Outcome[] {
  const next = applyStep(board, step);
  const steps = [...previous, step];
  const jumps = step.capture === null ? [] : jumpsFrom(next, step.to);
  if (jumps.length === 0) return [{ steps, board: next }];
  return jumps.flatMap((jump) => continueTurn(next, steps, jump));
}

/** All ways to finish a turn that begins with one of the given steps. */
export function completeTurns(board: Board, steps: readonly Step[]): Outcome[] {
  return steps.flatMap((step) => continueTurn(board, [], step));
}
