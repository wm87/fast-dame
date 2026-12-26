import { describe, expect, it } from 'vitest';
import {
  applyStep,
  createInitialBoard,
  gridPosition,
  KINGS,
  opponentOf,
  raysFrom,
  SQUARE_COUNT,
  SQUARE_NAMES,
  squareAt,
} from '../../src/core/board';
import { completeTurns, legalSteps } from '../../src/core/moves';
import type { Board, Player } from '../../src/core/types';
import { at, jump, makeBoard, slide } from '../helpers';

const SQUARES = [...Array(SQUARE_COUNT).keys()];

/** Number of different ways to play the given number of turns. */
function countLines(board: Board, player: Player, depth: number): number {
  const outcomes = completeTurns(board, legalSteps(board, player));
  if (depth === 1) return outcomes.length;
  return outcomes.reduce(
    (sum, outcome) => sum + countLines(outcome.board, opponentOf(player), depth - 1),
    0,
  );
}

describe('board', () => {
  it('names the dark squares from b8 to g1', () => {
    expect(SQUARE_NAMES.slice(0, 5)).toEqual(['b8', 'd8', 'f8', 'h8', 'a7']);
    expect(SQUARE_NAMES.at(-1)).toBe('g1');
    for (const square of SQUARES) expect(squareAt(...gridPosition(square))).toBe(square);
    expect(squareAt(0, 0)).toBeNull();
    expect(squareAt(8, 1)).toBeNull();
  });

  it('connects squares in both directions', () => {
    for (const square of SQUARES) {
      for (const { next } of raysFrom(square)) {
        expect(raysFrom(next).map((ray) => ray.next)).toContain(square);
      }
    }
    // 49 connections, each counted from both ends.
    expect(SQUARES.flatMap(raysFrom)).toHaveLength(98);
  });
});

describe('steps', () => {
  it('lead men forwards only', () => {
    const board = makeBoard({ red: 'c3', black: 'f6' });
    expect(legalSteps(board, 'red')).toEqual([slide('c3', 'b4'), slide('c3', 'd4')]);
    expect(legalSteps(board, 'black')).toEqual([slide('f6', 'e5'), slide('f6', 'g5')]);
  });

  it('lead kings in all directions, one square at a time', () => {
    const targets = legalSteps(makeBoard({ red: 'D4' }), 'red').map(({ to }) => SQUARE_NAMES[to]);
    expect(targets.sort()).toEqual(['c3', 'c5', 'e3', 'e5']);
  });

  it('turn a man into a king on the last row', () => {
    const board = applyStep(makeBoard({ red: 'c7' }), slide('c7', 'd8'));
    expect(board[at('d8')]).toBe(KINGS.red);
  });
});

describe('captures', () => {
  it('are compulsory', () => {
    const board = makeBoard({ red: 'a1 c3', black: 'd4' });
    expect(legalSteps(board, 'red')).toEqual([jump('c3', 'd4', 'e5')]);
  });

  it('need an empty square behind the piece', () => {
    const board = makeBoard({ red: 'c3', black: 'd4 e5' });
    expect(legalSteps(board, 'red')).toEqual([slide('c3', 'b4')]);
  });

  it('are made backwards by kings but not by men', () => {
    expect(legalSteps(makeBoard({ red: 'e5', black: 'd4' }), 'red')).toHaveLength(2);
    const board = makeBoard({ red: 'E5', black: 'd4' });
    expect(legalSteps(board, 'red')).toEqual([jump('e5', 'd4', 'c3')]);
  });

  it('continue as long as possible and may branch', () => {
    const board = makeBoard({ red: 'c3', black: 'd4 d6 f6' });
    const turns = completeTurns(board, legalSteps(board, 'red')).map(({ steps }) => steps);
    expect(turns).toEqual([
      [jump('c3', 'd4', 'e5'), jump('e5', 'd6', 'c7')],
      [jump('c3', 'd4', 'e5'), jump('e5', 'f6', 'g7')],
    ]);
  });

  it('continue backwards when the man has just become a king', () => {
    const board = makeBoard({ red: 'b6', black: 'c7 e7' });
    const [outcome] = completeTurns(board, legalSteps(board, 'red'));
    expect(outcome?.steps).toEqual([jump('b6', 'c7', 'd8'), jump('d8', 'e7', 'f6')]);
    expect(outcome?.board).toEqual(makeBoard({ red: 'F6' }));
  });
});

describe('move generator', () => {
  // Published reference values for checkers on 8 by 8 squares.
  it.each([
    [1, 7],
    [2, 49],
    [3, 302],
    [4, 1469],
    [5, 7361],
    [6, 36768],
  ])('finds all lines of %d turns', (depth, expected) => {
    expect(countLines(createInitialBoard(), 'red', depth)).toBe(expected);
  });
});
