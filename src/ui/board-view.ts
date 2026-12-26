import {
  countPieces,
  gridPosition,
  MEN,
  opponentOf,
  PIECES_PER_PLAYER,
  SIZE,
  SQUARE_COUNT,
  SQUARE_NAMES,
} from '../core/board';
import type { Board, Piece } from '../core/types';
import { createElement, getElement } from './dom';
import { formatPiece } from './format';

export interface BoardViewState {
  readonly board: Board;
  /** Squares with pieces that can be moved. */
  readonly sources: ReadonlySet<number>;
  readonly targets: ReadonlySet<number>;
  /** Squares with pieces that the selected one can capture. */
  readonly threats: ReadonlySet<number>;
  readonly selected: number | null;
  /** Squares touched by the last turn. */
  readonly trail: ReadonlySet<number>;
}

const MOVE_DURATION = 320;

function createPiece({ owner, isKing }: Piece): HTMLElement {
  return createElement('span', `piece piece--${owner}${isKing ? ' piece--king' : ''}`);
}

/** Flat board, also used by keyboards and screen readers in 3D. */
export class BoardView {
  readonly #cells: readonly HTMLButtonElement[];

  constructor(
    field: HTMLElement,
    onChoose: (square: number) => void,
    onFocus: (square: number | null) => void,
  ) {
    this.#cells = Array.from({ length: SQUARE_COUNT }, (_, square) => {
      const cell = createElement('button', 'cell');
      const [column, row] = gridPosition(square);
      cell.type = 'button';
      cell.style.setProperty('--column', String(column));
      cell.style.setProperty('--row', String(row));
      cell.addEventListener('click', () => {
        if (cell.getAttribute('aria-disabled') !== 'true') onChoose(square);
      });
      cell.addEventListener('focus', () => {
        onFocus(square);
      });
      cell.addEventListener('blur', () => {
        onFocus(null);
      });
      return cell;
    });
    field.append(...this.#cells);

    [...'abcdefgh'].forEach((letter, index) => {
      getElement('files', HTMLElement).append(createElement('span', '', letter));
      getElement('ranks', HTMLElement).append(createElement('span', '', String(SIZE - index)));
    });
  }

  render(state: BoardViewState): void {
    this.#cells.forEach((cell, square) => {
      this.#renderCell(cell, state, square);
    });
    // Each player collects the captured pieces of the opponent.
    for (const player of ['red', 'black'] as const) {
      const opponent = opponentOf(player);
      const captured = PIECES_PER_PLAYER - countPieces(state.board, opponent);
      const pieces = Array.from({ length: captured }, () => createPiece(MEN[opponent]));
      getElement(`${player}-tray`, HTMLElement).replaceChildren(...pieces);
    }
  }

  /** Position of the piece that is about to move, to be read before the next render. */
  pieceRect(square: number): DOMRect | undefined {
    return this.#cells[square]?.lastElementChild?.getBoundingClientRect();
  }

  /** Lets the piece on a square slide in from `origin`. */
  animateMove(square: number, origin: DOMRect): void {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cell = this.#cells[square];
    const piece = cell?.lastElementChild;
    if (!cell || !piece) return;

    const rect = piece.getBoundingClientRect();
    const x = origin.x + origin.width / 2 - rect.x - rect.width / 2;
    const y = origin.y + origin.height / 2 - rect.y - rect.height / 2;
    cell.classList.add('is-moving');
    const animation = piece.animate(
      [{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }],
      { duration: MOVE_DURATION, easing: 'cubic-bezier(0.3, 0.7, 0.3, 1)' },
    );
    animation.onfinish = () => {
      cell.classList.remove('is-moving');
    };
  }

  #renderCell(cell: HTMLButtonElement, state: BoardViewState, square: number): void {
    const isSource = state.sources.has(square);
    const isTarget = state.targets.has(square);
    const isThreat = state.threats.has(square);
    const isSelected = state.selected === square;
    const isActive = isSource || isTarget;

    cell.classList.toggle('is-source', isSource);
    cell.classList.toggle('is-target', isTarget);
    cell.classList.toggle('is-threat', isThreat);
    cell.classList.toggle('is-selected', isSelected);
    cell.classList.toggle('is-trail', state.trail.has(square));
    cell.classList.remove('is-moving');
    cell.setAttribute('aria-disabled', String(!isActive));
    cell.tabIndex = isActive ? 0 : -1;

    const piece = state.board[square] ?? null;
    let label = `${SQUARE_NAMES[square]}: ${formatPiece(piece)}`;
    if (isSelected) label += ', ausgewählt';
    else if (isTarget) label += ', mögliches Ziel';
    else if (isThreat) label += ', kann geschlagen werden';
    else if (isSource) label += ', ziehbar';
    cell.setAttribute('aria-label', label);
    cell.replaceChildren(...(piece ? [createPiece(piece)] : []));
  }
}
