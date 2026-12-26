import { describe, expect, it } from 'vitest';
import {
  availableSteps,
  chainSquare,
  createGame,
  playStep,
  playTimeout,
  playTurn,
  QUIET_LIMIT,
  replay,
} from '../../src/core/game';
import { at, jump, makeGame, route, slide, turn } from '../helpers';

describe('turn', () => {
  const chain = playStep(makeGame({ red: 'a1 c3', black: 'd4 f6 h8' }), route('c3', 'e5'));

  it('passes to the opponent after a step without a capture', () => {
    const state = playStep(createGame(), route('c3', 'd4'));
    expect(state).toMatchObject({ phase: 'move', current: 'black' });
    expect(state.turns).toEqual([turn(slide('c3', 'd4'))]);
  });

  it('continues with the same piece while it can capture', () => {
    expect(chain).toMatchObject({ phase: 'chain', current: 'red' });
    expect(chainSquare(chain)).toBe(at('e5'));
    expect(availableSteps(chain)).toEqual([jump('e5', 'f6', 'g7')]);

    const after = playStep(chain, route('e5', 'g7'));
    expect(after).toMatchObject({ phase: 'move', current: 'black' });
    expect(after.turns).toEqual([turn(jump('c3', 'd4', 'e5'), jump('e5', 'f6', 'g7'))]);
  });

  it('rejects illegal steps', () => {
    expect(() => playStep(chain, route('a1', 'b2'))).toThrow(/Illegal step/);
    expect(() => playStep(createGame(), route('c3', 'c5'))).toThrow(/Illegal step/);
    expect(() => replay([turn(slide('c3', 'd4')), turn(slide('e3', 'f4'))])).toThrow(/Illegal/);
  });
});

describe('timeout', () => {
  it('passes the turn without a move', () => {
    const state = playTimeout(createGame());
    expect(state).toMatchObject({ phase: 'move', current: 'black' });
    expect(state.turns).toEqual([{ steps: [], isTimeout: true }]);
    expect(replay(state.turns)).toEqual(state);
  });

  it('keeps the captures already made', () => {
    const start = makeGame({ red: 'c3', black: 'd4 f6 h8' });
    const state = playTimeout(playStep(start, route('c3', 'e5')));
    const last = { steps: [jump('c3', 'd4', 'e5')], isTimeout: true };
    expect(state).toMatchObject({ phase: 'move', current: 'black', turns: [last] });
    expect(playTurn(start, last)).toEqual(state);
  });

  it('is rejected after a complete turn or the end of the game', () => {
    const late = { steps: [slide('c3', 'd4')], isTimeout: true };
    expect(() => playTurn(createGame(), late)).toThrow(/already complete/);
    const over = playStep(makeGame({ red: 'c3', black: 'd4' }), route('c3', 'e5'));
    expect(() => playTimeout(over)).toThrow(/already over/);
  });

  it('does not allow an unfinished turn in the middle of a game', () => {
    const start = makeGame({ red: 'c3', black: 'd4 f6 h8' });
    const chain = playTurn(start, turn(jump('c3', 'd4', 'e5')));
    expect(() => playTurn(chain, turn(jump('e5', 'f6', 'g7')))).toThrow(/incomplete/);
  });
});

describe('end of the game', () => {
  it('is reached when all pieces of a player are captured', () => {
    const over = playStep(makeGame({ red: 'c3', black: 'd4' }), route('c3', 'e5'));
    expect(over).toMatchObject({ phase: 'over', result: { winner: 'red', kind: 'captured' } });
    expect(availableSteps(over)).toEqual([]);
  });

  it('is reached when a player is blocked', () => {
    const over = playStep(makeGame({ red: 'b4 d2', black: 'a5' }), route('d2', 'c3'));
    expect(over).toMatchObject({ phase: 'over', result: { winner: 'red', kind: 'blocked' } });
  });

  it('is a draw when a position occurs for the third time', () => {
    let state = makeGame({ red: 'A1', black: 'H8' });
    const cycle = [route('a1', 'b2'), route('h8', 'g7'), route('b2', 'a1'), route('g7', 'h8')];
    for (const next of [...cycle, ...cycle]) state = playStep(state, next);
    expect(state.phase).toBe('move');
    state = playStep(state, route('a1', 'b2'));
    expect(state.result).toEqual({ winner: null, kind: 'repetition' });
  });

  it('is a draw after too many turns that only move kings', () => {
    const positions = Array.from({ length: QUIET_LIMIT }, (_, index) => String(index));
    const state = makeGame({ red: 'A1 c3', black: 'H8' });
    const next = playStep({ ...state, positions: positions.slice(1) }, route('a1', 'b2'));
    expect(next.result).toBeNull();
    const over = playStep({ ...state, positions }, route('a1', 'b2'));
    expect(over.result).toEqual({ winner: null, kind: 'quiet' });
    const reset = playStep({ ...state, positions }, route('c3', 'd4'));
    expect(reset.positions).toHaveLength(1);
  });
});
