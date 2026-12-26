import { describe, expect, it } from 'vitest';
import { createSession, type Session } from '../../src/app/session';
import { computeStats } from '../../src/app/stats';
import { parseSession, serializeSession } from '../../src/app/storage';
import { playTimeout, replay } from '../../src/core/game';
import type { Turn } from '../../src/core/types';
import { jump, slide, turn } from '../helpers';

/** Red gives away a man and black captures it. */
const OPENING: readonly Turn[] = [
  turn(slide('c3', 'd4')),
  turn(slide('f6', 'g5')),
  turn(slide('d4', 'c5')),
  turn(jump('b6', 'c5', 'd4')),
];

describe('saved sessions', () => {
  it('are restored unchanged, including timeouts and turns taken back', () => {
    const session: Session = {
      ...createSession(),
      game: playTimeout(replay(OPENING.slice(0, 2))),
      score: { red: 3, black: 2 },
    };
    expect(parseSession(serializeSession(session))).toEqual(session);
    const undone = { ...session, game: replay(OPENING.slice(0, 2)), undone: OPENING.slice(2) };
    expect(parseSession(serializeSession(undone))).toEqual(undone);
  });

  it('are rejected when they are damaged', () => {
    const session = createSession();
    const save = (turns: unknown, undone: unknown = [], changes: object = {}): string =>
      JSON.stringify({ ...session, version: 1, turns, undone, ...changes });
    const first = turn(slide('c3', 'd4'));

    expect(parseSession(save([first]))).not.toBeNull();
    expect(parseSession('{')).toBeNull();
    expect(parseSession('{"version":1}')).toBeNull();
    expect(parseSession(save([first], [], { version: 2 }))).toBeNull();
    expect(parseSession(save([first, first]))).toBeNull();
    expect(parseSession(save([first], [first]))).toBeNull();
    expect(parseSession(save([{ steps: [], isTimeout: false }]))).toBeNull();
    expect(parseSession(save([turn({ from: 0, to: 32, capture: null })]))).toBeNull();
    const settings = { ...session.settings, timeLimit: 5 };
    expect(parseSession(save([first], [], { settings }))).toBeNull();
  });
});

describe('computeStats', () => {
  it('counts turns, captures and timeouts per player', () => {
    const { turns } = playTimeout(replay(OPENING));
    const stats = computeStats(turns);
    expect(stats.red).toEqual({ turns: 2, captures: 0, longestChain: 0, kings: 0, timeouts: 1 });
    expect(stats.black).toEqual({ turns: 2, captures: 1, longestChain: 1, kings: 0, timeouts: 0 });
  });
});
