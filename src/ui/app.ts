import type { GameController } from '../app/controller';
import type { GameEvent } from '../app/events';
import { TIME_LIMITS, type Mode, type Session } from '../app/session';
import type { Difficulty } from '../core/ai';
import { availableSteps, chainSquare, lastStep } from '../core/game';
import type { GameResult } from '../core/types';
import { BoardView, type BoardViewState } from './board-view';
import { Dialogs } from './dialogs';
import { getElement } from './dom';
import { formatReason, formatResult } from './format';
import { PanelView } from './panel-view';
import { playSound } from './sound';
import type { Stage } from './stage';

/** Time in milliseconds to watch the victory in the scene. */
const CELEBRATION = 2800;
/** Time in seconds until a flying piece touches the board in the scene. */
const LANDING = 0.5;
/** Last seconds of a turn that can be heard. */
const COUNTDOWN = 5;

/** Renders the session and translates user input into controller calls. */
export class App {
  readonly #controller: GameController;
  readonly #stage: Stage | undefined;
  readonly #board: BoardView;
  readonly #dialogs: Dialogs;
  readonly #panel = new PanelView();
  #selected: number | null = null;

  constructor(controller: GameController, stage?: Stage) {
    this.#controller = controller;
    this.#stage = stage;
    const choose = (square: number): void => {
      this.#choose(square);
    };
    const updatePause = (): void => {
      controller.setPaused(document.hidden || this.#dialogs.isOpen);
    };
    this.#board = new BoardView(getElement('field', HTMLElement), choose, (square) => {
      stage?.focus(square);
    });
    const handleToggle = (): void => {
      updatePause();
      this.#panel.showLatestTurn();
    };
    this.#dialogs = new Dialogs(() => {
      controller.newGame();
    }, handleToggle);
    stage?.onChoose(choose);
    this.#bindControls();
    document.addEventListener('visibilitychange', updatePause);
    document.addEventListener('keydown', (event) => {
      this.#handleKey(event);
    });
    controller.subscribe((session, event) => {
      this.#handleEvent(session, event);
    });
    controller.subscribeClock((secondsLeft) => {
      this.#handleClock(secondsLeft);
    });
    updatePause();
    this.#render();
  }

  /** Square of the piece to be moved, which is fixed while it goes on capturing. */
  get #source(): number | null {
    return chainSquare(this.#controller.session.game) ?? this.#selected;
  }

  #bindControls(): void {
    const { undo, redo, newGame, sound, mode, difficulty, timeLimit } = this.#panel;
    const camera = getElement('camera', HTMLButtonElement);
    camera.hidden = !this.#stage;

    undo.addEventListener('click', () => {
      this.#controller.undo();
    });
    redo.addEventListener('click', () => {
      this.#controller.redo();
    });
    newGame.addEventListener('click', () => {
      this.#requestNewGame();
    });
    camera.addEventListener('click', () => {
      this.#stage?.returnHome();
    });
    sound.addEventListener('click', () => {
      this.#controller.changeSettings({ sound: !this.#controller.session.settings.sound });
    });
    mode.addEventListener('change', () => {
      this.#controller.changeSettings({ mode: mode.value as Mode });
    });
    difficulty.addEventListener('change', () => {
      this.#controller.changeSettings({ difficulty: difficulty.value as Difficulty });
    });
    timeLimit.addEventListener('change', () => {
      const seconds = TIME_LIMITS.find((limit) => String(limit) === timeLimit.value);
      if (seconds !== undefined) this.#controller.changeSettings({ timeLimit: seconds });
    });
  }

  #handleKey(event: KeyboardEvent): void {
    if (event.repeat || event.altKey || this.#dialogs.isOpen) return;
    const key = event.key.toLowerCase();

    if (event.ctrlKey || event.metaKey) {
      if (key !== 'z' && key !== 'y') return;
      event.preventDefault();
      if (key === 'y' || event.shiftKey) this.#controller.redo();
      else this.#controller.undo();
      return;
    }

    if (key === 'escape') {
      this.#selected = null;
      this.#render();
    } else if (key === 'n') {
      this.#requestNewGame();
    } else if (key === 'u') {
      this.#controller.undo();
    } else if (key === 'r') {
      this.#controller.redo();
    }
  }

  #handleEvent({ game, settings }: Session, event: GameEvent): void {
    const isStep = event === 'move' || event === 'capture' || event === 'king';
    const step = isStep ? lastStep(game) : null;
    const origin = step && this.#board.pieceRect(step.from);

    this.#selected = null;
    this.#render();

    if (step && origin) this.#board.animateMove(step.to, origin);
    if (settings.sound) playSound(event, isStep && this.#stage ? LANDING : 0);
    if (event === 'newGame') this.#stage?.returnHome();
    if ((event === 'win' || event === 'draw') && game.result) this.#finish(game.result);
  }

  #handleClock(secondsLeft: number | null): void {
    this.#panel.renderClock(secondsLeft);
    const isCountdown = secondsLeft !== null && secondsLeft > 0 && secondsLeft <= COUNTDOWN;
    if (isCountdown && this.#controller.session.settings.sound) playSound('tick');
  }

  #finish(result: GameResult): void {
    if (!this.#stage || !result.winner) {
      this.#showResult(result);
      return;
    }
    this.#stage.celebrate();
    setTimeout(() => {
      // A new game may already have been started in the meantime.
      if (this.#controller.session.game.result === result) this.#showResult(result);
    }, CELEBRATION);
  }

  #showResult(result: GameResult): void {
    const { mode } = this.#controller.session.settings;
    this.#dialogs.showResult(formatResult(result, mode), formatReason(result, mode));
  }

  #requestNewGame(): void {
    const { phase, turns } = this.#controller.session.game;
    if (turns.length === 0) return;
    if (phase === 'over') this.#controller.newGame();
    else this.#dialogs.confirmNewGame();
  }

  #choose(square: number): void {
    if (this.#controller.isComputerTurn) return;
    const steps = availableSteps(this.#controller.session.game);
    const source = this.#source;
    const step = steps.find(({ from, to }) => from === source && to === square);
    if (step) {
      this.#controller.play(step);
      return;
    }
    const isSource = steps.some(({ from }) => from === square);
    this.#selected = isSource && square !== this.#selected ? square : null;
    this.#render();
  }

  #render(): void {
    const { session, isComputerTurn } = this.#controller;
    const { game } = session;
    const steps = isComputerTurn ? [] : availableSteps(game);
    const selected = isComputerTurn ? null : this.#source;
    const options = steps.filter(({ from }) => from === selected);
    const lastTurn = game.turns.at(-1)?.steps ?? [];

    const state: BoardViewState = {
      board: game.board,
      sources: new Set(steps.map(({ from }) => from)),
      targets: new Set(options.map(({ to }) => to)),
      threats: new Set(options.flatMap(({ capture }) => (capture === null ? [] : [capture]))),
      selected,
      trail: new Set(lastTurn.flatMap(({ from, to }) => [from, to])),
    };
    this.#board.render(state);
    this.#stage?.render(state);
    this.#panel.render(this.#controller, selected !== null);
  }
}
