import { describe, expect, it } from 'vitest';
import type { GameResult } from '../../src/core/types';
import { formatReason, formatResult, formatTime, formatTurn } from '../../src/ui/format';
import { jump, slide, turn } from '../helpers';

describe('formatResult and formatReason', () => {
  const lost: GameResult = { winner: 'black', kind: 'blocked' };
  const won: GameResult = { winner: 'red', kind: 'captured' };

  it('address the player in a game against the computer', () => {
    expect(formatResult(won, 'computer')).toBe('Du hast gewonnen!');
    expect(formatReason(won, 'computer')).toBe('Der Computer hat keine Steine mehr.');
    expect(formatResult(lost, 'computer')).toBe('Der Computer hat gewonnen!');
    expect(formatReason(lost, 'computer')).toBe('Du kannst keinen Stein mehr ziehen.');
  });

  it('name the colours in a game between two players', () => {
    expect(formatResult(lost, 'local')).toBe('Schwarz hat gewonnen!');
    expect(formatReason(lost, 'local')).toBe('Rot kann keinen Stein mehr ziehen.');
  });

  it('explain a draw', () => {
    expect(formatResult({ winner: null, kind: 'quiet' }, 'local')).toBe('Unentschieden');
    expect(formatReason({ winner: null, kind: 'quiet' }, 'local')).toMatch(/^50 Züge/);
    expect(formatReason({ winner: null, kind: 'repetition' }, 'local')).toMatch(/dritten Mal/);
  });
});

describe('formatTurn', () => {
  it('shows moves, chains and timeouts', () => {
    const chain = [jump('c3', 'd4', 'e5'), jump('e5', 'f6', 'g7')];
    expect(formatTurn(turn(slide('c3', 'd4')))).toBe('c3-d4');
    expect(formatTurn(turn(...chain))).toBe('c3xe5xg7');
    expect(formatTurn({ steps: chain.slice(0, 1), isTimeout: true })).toBe(
      'c3xe5 (Zeit abgelaufen)',
    );
    expect(formatTurn({ steps: [], isTimeout: true })).toBe('Zeit abgelaufen');
  });
});

describe('formatTime', () => {
  it('pads the seconds', () => {
    expect([60, 42, 9, 0].map(formatTime)).toEqual(['1:00', '0:42', '0:09', '0:00']);
  });
});
