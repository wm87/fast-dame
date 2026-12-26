import { applyStep, createInitialBoard, isCrowning } from '../core/board';
import { playerOfTurn } from '../core/game';
import type { Player, Turn } from '../core/types';

export interface PlayerStats {
  readonly turns: number;
  readonly captures: number;
  /** Most captures in a single turn. */
  readonly longestChain: number;
  readonly kings: number;
  readonly timeouts: number;
}

/** Derives the statistics of a game by replaying its turns. */
export function computeStats(turns: readonly Turn[]): Record<Player, PlayerStats> {
  const stats = {
    red: { turns: 0, captures: 0, longestChain: 0, kings: 0, timeouts: 0 },
    black: { turns: 0, captures: 0, longestChain: 0, kings: 0, timeouts: 0 },
  };
  let board = createInitialBoard();
  turns.forEach(({ steps, isTimeout }, index) => {
    const own = stats[playerOfTurn(index)];
    const captures = steps.filter(({ capture }) => capture !== null).length;
    if (steps.length > 0) own.turns += 1;
    if (isTimeout) own.timeouts += 1;
    own.captures += captures;
    own.longestChain = Math.max(own.longestChain, captures);
    for (const step of steps) {
      if (isCrowning(board, step)) own.kings += 1;
      board = applyStep(board, step);
    }
  });
  return stats;
}
