import { getElement } from './dom';

/** Opens the dialogs and reports every change of what covers the board. */
export class Dialogs {
  readonly #confirm = getElement('confirm-dialog', HTMLDialogElement);
  readonly #result = getElement('result-dialog', HTMLDialogElement);
  readonly #onToggle: () => void;

  constructor(onNewGame: () => void, onToggle: () => void) {
    this.#onToggle = onToggle;
    for (const name of ['rules', 'menu']) {
      const dialog = getElement(`${name}-dialog`, HTMLDialogElement);
      dialog.addEventListener('close', onToggle);
      getElement(name, HTMLButtonElement).addEventListener('click', () => {
        this.#open(dialog);
      });
    }
    for (const dialog of [this.#confirm, this.#result]) {
      dialog.addEventListener('close', () => {
        onToggle();
        if (dialog.returnValue === 'new-game') onNewGame();
      });
    }
  }

  get isOpen(): boolean {
    return document.querySelector('dialog[open]') !== null;
  }

  confirmNewGame(): void {
    this.#open(this.#confirm);
  }

  showResult(title: string, text: string): void {
    getElement('result-title', HTMLElement).textContent = title;
    getElement('result-text', HTMLElement).textContent = text;
    this.#open(this.#result);
  }

  #open(dialog: HTMLDialogElement): void {
    dialog.returnValue = '';
    dialog.showModal();
    this.#onToggle();
  }
}
