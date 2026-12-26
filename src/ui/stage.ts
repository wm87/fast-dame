import type { BoardViewState } from './board-view';

/** Optional visual board that is shown instead of the flat HTML board. */
export interface Stage {
  onChoose(listener: (square: number) => void): void;
  render(state: BoardViewState): void;
  /** Marks the square that has the keyboard focus. */
  focus(square: number | null): void;
  /** Moves the camera back to the playing position. */
  returnHome(): void;
  celebrate(): void;
}
