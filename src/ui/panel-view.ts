import type { GameController } from '../app/controller';
import type { Session } from '../app/session';
import { computeStats, type PlayerStats } from '../app/stats';
import { countKings, countPieces } from '../core/board';
import type { Player } from '../core/types';
import { createElement, getElement } from './dom';
import { formatLogEntry, formatStatus, formatTime, playerName } from './format';

const PLAYERS: readonly Player[] = ['red', 'black'];
/** Seconds from which the clock is emphasised. */
const URGENT = 10;

const STAT_ROWS: readonly (readonly [string, keyof PlayerStats])[] = [
  ['Züge', 'turns'],
  ['Geschlagen', 'captures'],
  ['Längste Schlagfolge', 'longestChain'],
  ['Umwandlungen', 'kings'],
  ['Zeit abgelaufen', 'timeouts'],
];

/** Shows status, clock, controls, players, statistics and the log of turns. */
export class PanelView {
  readonly undo = getElement('undo', HTMLButtonElement);
  readonly redo = getElement('redo', HTMLButtonElement);
  readonly newGame = getElement('new-game', HTMLButtonElement);
  readonly sound = getElement('sound', HTMLButtonElement);
  readonly mode = getElement('mode', HTMLSelectElement);
  readonly difficulty = getElement('difficulty', HTMLSelectElement);
  readonly timeLimit = getElement('time-limit', HTMLSelectElement);
  readonly #status = getElement('status', HTMLElement);
  readonly #clock = getElement('clock', HTMLElement);
  readonly #log = getElement('log', HTMLOListElement);
  readonly #stats = getElement('stats', HTMLTableSectionElement);

  render(controller: GameController, hasSource: boolean): void {
    const { session, isComputerTurn } = controller;
    this.#status.textContent = formatStatus(session, isComputerTurn, hasSource);
    this.undo.disabled = !controller.canUndo;
    this.redo.disabled = !controller.canRedo;
    this.#renderControls(session);
    for (const player of PLAYERS) this.#renderPlayer(session, player);
    this.#renderStats(session);
    this.#renderLog(session);
  }

  renderClock(secondsLeft: number | null): void {
    this.#clock.textContent = secondsLeft === null ? '' : formatTime(secondsLeft);
    this.#clock.classList.toggle('is-urgent', secondsLeft !== null && secondsLeft <= URGENT);
  }

  /** Scrolls the log to its end, which has no effect while the menu is closed. */
  showLatestTurn(): void {
    this.#log.scrollTop = this.#log.scrollHeight;
  }

  #renderControls({ game, settings }: Session): void {
    this.newGame.disabled = game.turns.length === 0;
    this.newGame.classList.toggle('button--primary', game.phase === 'over');
    this.mode.value = settings.mode;
    this.difficulty.value = settings.difficulty;
    this.difficulty.disabled = settings.mode === 'local';
    this.timeLimit.value = String(settings.timeLimit);
    this.sound.textContent = settings.sound ? 'Ton: an' : 'Ton: aus';
  }

  #renderPlayer({ game, settings, score }: Session, player: Player): void {
    const isActive = game.current === player && game.phase !== 'over';
    getElement(`${player}-card`, HTMLElement).classList.toggle('is-active', isActive);
    const values = {
      name: playerName(player, settings.mode),
      pieces: countPieces(game.board, player),
      kings: countKings(game.board, player),
      score: score[player],
    };
    for (const [key, value] of Object.entries(values)) {
      getElement(`${player}-${key}`, HTMLElement).textContent = String(value);
    }
  }

  #renderStats({ game, settings }: Session): void {
    for (const player of PLAYERS) {
      const heading = getElement(`${player}-stats`, HTMLElement);
      heading.textContent = playerName(player, settings.mode);
    }
    const stats = computeStats(game.turns);
    const rows = STAT_ROWS.map(([label, key]) => {
      const row = createElement('tr');
      const heading = createElement('th', '', label);
      heading.scope = 'row';
      row.append(
        heading,
        ...PLAYERS.map((player) => createElement('td', '', String(stats[player][key]))),
      );
      return row;
    });
    this.#stats.replaceChildren(...rows);
  }

  #renderLog({ game, settings }: Session): void {
    this.#log.replaceChildren(
      ...game.turns.map((turn, index) =>
        createElement('li', '', formatLogEntry(turn, index, settings.mode)),
      ),
    );
    this.showLatestTurn();
  }
}
