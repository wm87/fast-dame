import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GameController } from '../../src/app/controller';
import { createSession, type Settings } from '../../src/app/session';
import type { GameState } from '../../src/core/game';
import { makeGame, route, seededRandom, slide, turn } from '../helpers';

function createController(settings: Partial<Settings> = {}, game?: GameState): GameController {
  const session = createSession();
  return new GameController(
    { ...session, game: game ?? session.game, settings: { ...session.settings, ...settings } },
    { random: seededRandom(1) },
  );
}

/** Red captures twice in one turn. */
const CHAIN = { red: 'a1 c3', black: 'd4 f6 h8' };

/** Collects what the clock shows. */
function watchClock(controller: GameController): (number | null)[] {
  const shown: (number | null)[] = [];
  controller.subscribeClock((secondsLeft) => shown.push(secondsLeft));
  return shown;
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('GameController', () => {
  it('lets the computer answer after a pause', () => {
    const controller = createController();
    controller.play(route('c3', 'd4'));
    expect(controller.isComputerTurn).toBe(true);
    vi.advanceTimersByTime(799);
    expect(controller.session.game.turns).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(controller.session.game.turns).toHaveLength(2);
    expect(controller.isComputerTurn).toBe(false);
  });

  it('ignores the player during the turn of the computer', () => {
    const controller = createController();
    controller.play(route('c3', 'd4'));
    const before = controller.session;
    controller.play(route('e3', 'f4'));
    controller.undo();
    controller.redo();
    expect(controller.session).toBe(before);
  });

  it('lets the computer capture step by step', () => {
    const game = makeGame({ red: 'e5 c3 g1', black: 'f6 h8' }, 'black');
    const controller = createController({}, game);
    controller.start();
    vi.advanceTimersByTime(800);
    expect(controller.session.game.phase).toBe('chain');
    controller.changeSettings({ sound: false });
    vi.advanceTimersByTime(800);
    expect(controller.session.game).toMatchObject({ phase: 'move', current: 'red' });
  });

  it('takes back and repeats a turn together with the reply of the computer', () => {
    const controller = createController();
    expect(controller.canUndo).toBe(false);
    controller.play(route('c3', 'd4'));
    vi.advanceTimersByTime(800);
    const { game } = controller.session;

    controller.undo();
    expect(controller.session.game).toEqual(createSession().game);
    expect(controller.canRedo).toBe(true);
    controller.redo();
    expect(controller.session.game).toEqual(game);
    expect(controller.canRedo).toBe(false);
  });

  it('takes back single turns between two players', () => {
    const controller = createController({ mode: 'local' });
    controller.play(route('c3', 'd4'));
    controller.play(route('b6', 'a5'));
    controller.undo();
    expect(controller.session.game.turns).toEqual([turn(slide('c3', 'd4'))]);
    controller.play(route('b6', 'c5'));
    expect(controller.canRedo).toBe(false);
  });

  it('counts a win and keeps the score for the next game', () => {
    const controller = createController({}, makeGame({ red: 'c3', black: 'd4' }));
    controller.play(route('c3', 'e5'));
    expect(controller.session.game.phase).toBe('over');
    expect(controller.canUndo).toBe(false);
    controller.newGame();
    expect(controller.session.score).toEqual({ red: 1, black: 0 });
    expect(controller.session.game).toEqual(createSession().game);
  });
});

describe('clock', () => {
  it('starts after the first turn and passes the turn when the time is up', () => {
    const controller = createController({ mode: 'local', timeLimit: 30 });
    const shown = watchClock(controller);
    controller.start();
    vi.advanceTimersByTime(90_000);
    expect(shown).toEqual([null]);

    controller.play(route('c3', 'd4'));
    vi.advanceTimersByTime(29_000);
    expect(shown.at(-1)).toBe(1);
    expect(controller.session.game.current).toBe('black');
    vi.advanceTimersByTime(1000);
    expect(controller.session.game.current).toBe('red');
    expect(controller.session.game.turns.at(-1)).toEqual({ steps: [], isTimeout: true });
    expect(shown.at(-1)).toBe(30);
  });

  it('does not measure the computer and can be switched off', () => {
    const controller = createController({ timeLimit: 60 });
    const shown = watchClock(controller);
    controller.play(route('c3', 'd4'));
    expect(shown).toEqual([null]);
    vi.advanceTimersByTime(800);
    expect(shown.at(-1)).toBe(60);
    controller.changeSettings({ timeLimit: 0 });
    expect(shown.at(-1)).toBeNull();
  });

  it('keeps running through a chain and when the sound is changed', () => {
    const game = { ...makeGame(CHAIN), turns: [turn(slide('b2', 'c3')), turn(slide('e5', 'd4'))] };
    const controller = createController({ mode: 'local' }, game);
    const shown = watchClock(controller);
    controller.start();
    vi.advanceTimersByTime(20_000);
    controller.play(route('c3', 'e5'));
    controller.changeSettings({ sound: false });
    vi.advanceTimersByTime(1000);
    expect(controller.session.game.phase).toBe('chain');
    expect(shown.at(-1)).toBe(39);
  });

  it('stands still while the game is paused', () => {
    const controller = createController({ mode: 'local' });
    const shown = watchClock(controller);
    controller.play(route('c3', 'd4'));
    controller.setPaused(true);
    vi.advanceTimersByTime(120_000);
    expect(shown.at(-1)).toBe(60);
    controller.setPaused(false);
    vi.advanceTimersByTime(2000);
    expect(shown.at(-1)).toBe(58);
  });
});
