import { describe, expect, it } from 'vitest';
import { applyStep, createInitialBoard, SQUARE_COUNT } from '../../src/core/board';
import type { Player } from '../../src/core/types';
import {
  FIELD_SIZE,
  placesOf,
  poseOf,
  reassign,
  SPACING,
  squareNear,
  TRAY_X,
} from '../../src/scene/layout';
import { at, jump, makeBoard, slide } from '../helpers';

const PLAYERS: readonly Player[] = ['red', 'black'];

describe('squareNear', () => {
  it('finds every dark square at the position of its piece', () => {
    for (let square = 0; square < SQUARE_COUNT; square++) {
      const { x, z } = poseOf('red', square);
      expect(squareNear(x, z)).toBe(square);
      expect(squareNear(x + 0.7, z - 0.7)).toBe(square);
      expect(squareNear(x + SPACING, z)).toBeNull();
    }
  });

  it('puts a1 at the near left and h8 at the far right', () => {
    expect(squareNear(-5, 5)).toBe(at('a1'));
    expect(squareNear(5, -5)).toBe(at('h8'));
    expect(squareNear(TRAY_X, 0)).toBeNull();
  });
});

describe('poseOf', () => {
  it('keeps the captured pieces of both players apart and inside the trays', () => {
    const poses = PLAYERS.flatMap((player) =>
      Array.from({ length: 12 }, (_, slot) => poseOf(player, SQUARE_COUNT + slot)),
    );
    expect(new Set(poses.map(({ x, z }) => `${x}/${z.toFixed(3)}`)).size).toBe(24);
    for (const { z } of poses) expect(Math.abs(z)).toBeLessThan(FIELD_SIZE);
  });
});

describe('reassign', () => {
  it('moves only the piece that was played', () => {
    const start = createInitialBoard();
    const before = placesOf(start, 'red');
    const after = reassign(before, 'red', applyStep(start, slide('c3', 'd4')));
    expect(after).toEqual(before.map((place) => (place === at('c3') ? at('d4') : place)));
  });

  it('puts a captured piece into the first free slot', () => {
    const board = makeBoard({ red: 'c3', black: 'd4 h8' });
    const before = placesOf(board, 'black');
    const after = reassign(before, 'black', applyStep(board, jump('c3', 'd4', 'e5')));
    expect(before).toContain(SQUARE_COUNT + 9);
    expect(after[before.indexOf(at('d4'))]).toBe(SQUARE_COUNT + 10);
    expect(after[before.indexOf(at('h8'))]).toBe(at('h8'));
  });

  it('returns the moved and the captured piece to their own squares', () => {
    const before = makeBoard({ red: 'c3 g1' });
    const after = makeBoard({ red: 'b4' });
    const places = placesOf(after, 'red');
    const restored = reassign(places, 'red', before);
    expect(restored[places.indexOf(at('b4'))]).toBe(at('c3'));
    expect([...restored].sort((a, b) => a - b)).toEqual(placesOf(before, 'red'));
  });
});
