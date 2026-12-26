import { describe, expect, it } from 'vitest';
import { chooseTurn, type Difficulty } from '../../src/core/ai';
import { countPieces, PIECES_PER_PLAYER } from '../../src/core/board';
import {
  availableSteps,
  createGame,
  playerOfTurn,
  playStep,
  playTurn,
  replay,
  type GameState,
} from '../../src/core/game';
import type { Player } from '../../src/core/types';
import { at, jump, makeGame, route, seededRandom, turn } from '../helpers';

const LEVELS = ['easy', 'medium', 'hard'] satisfies Difficulty[];

function playGame(levels: Record<Player, Difficulty>, seed: number): GameState {
  const random = seededRandom(seed);
  let state = createGame();
  while (state.phase !== 'over') {
    state = playTurn(state, turn(...chooseTurn(state, levels[state.current], random)));
    for (const player of ['red', 'black'] as const) {
      const lost = state.turns
        .filter((_, index) => playerOfTurn(index) !== player)
        .flatMap(({ steps }) => steps.filter(({ capture }) => capture !== null)).length;
      expect(countPieces(state.board, player) + lost).toBe(PIECES_PER_PLAYER);
    }
  }
  return state;
}

describe('computer player', () => {
  it.each(LEVELS)('plays a legal turn on level %s', (difficulty) => {
    const state = playStep(createGame(), route('c3', 'd4'));
    const [first] = chooseTurn(state, difficulty, seededRandom(1));
    expect(availableSteps(state)).toContainEqual(first);
  });

  it.each(['medium', 'hard'] as const)('captures as much as it can on level %s', (difficulty) => {
    const state = makeGame({ red: 'c3', black: 'b4 d4 f6' });
    const steps = [jump('c3', 'd4', 'e5'), jump('e5', 'f6', 'g7')];
    expect(chooseTurn(state, difficulty, seededRandom(1))).toEqual(steps);
    // Also when it takes over in the middle of the turn.
    const chain = playStep(state, route('c3', 'e5'));
    expect(chooseTurn(chain, difficulty, seededRandom(1))).toEqual(steps.slice(1));
  });

  it.each(['medium', 'hard'] as const)('does not give away a man on level %s', (difficulty) => {
    const state = makeGame({ red: 'a1 c3', black: 'e5' });
    for (let seed = 1; seed <= 10; seed++) {
      const [first] = chooseTurn(state, difficulty, seededRandom(seed));
      expect(first?.to).not.toBe(at('d4'));
    }
  });

  it('fails clearly when there is no legal turn', () => {
    const state = makeGame({ red: 'b4 c3', black: 'a5' }, 'black');
    expect(() => chooseTurn(state, 'hard')).toThrow(/No legal turn/);
  });

  it('finishes complete games, and the higher level wins more often', () => {
    const wins: Record<Difficulty, number> = { easy: 0, medium: 0, hard: 0 };
    for (let seed = 1; seed <= 20; seed++) {
      const levels: Record<Player, Difficulty> =
        seed % 2 === 0 ? { red: 'medium', black: 'easy' } : { red: 'easy', black: 'medium' };
      const over = playGame(levels, seed);
      expect(replay(over.turns)).toEqual(over);
      const winner = over.result?.winner;
      if (winner) wins[levels[winner]] += 1;
    }
    expect(wins.medium).toBeGreaterThan(wins.easy * 2);
  }, 60_000);
});
