import { readFileSync } from 'node:fs';
import { vi } from 'vitest';
import { GameController } from '../../src/app/controller';
import { createSession } from '../../src/app/session';
import type { GameState } from '../../src/core/game';
import { App } from '../../src/ui/app';

export function element(selector: string): HTMLElement {
  const found = document.querySelector<HTMLElement>(selector);
  if (!found) throw new Error(`${selector} not found`);
  return found;
}

export function square(name: string): HTMLElement {
  return element(`[aria-label^="${name}:"]`);
}

export function labelOf(name: string): string | null {
  return square(name).getAttribute('aria-label');
}

export function press(key: string, options: KeyboardEventInit = {}): void {
  document.body.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, ...options }));
}

/** Starts a game for two players with 30 seconds per turn. */
export function startApp(game?: GameState): GameController {
  const session = createSession();
  const controller = new GameController({
    ...session,
    game: game ?? session.game,
    settings: { mode: 'local', difficulty: 'easy', timeLimit: 30, sound: false },
  });
  new App(controller);
  controller.start();
  return controller;
}

/** Loads the page with simulated time and returns a function that cleans up. */
export function setUpPage(): () => void {
  const page = new DOMParser().parseFromString(readFileSync('index.html', 'utf8'), 'text/html');
  document.body.replaceChildren(...page.body.children);
  vi.useFakeTimers();
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute('open', '');
  };

  // The document outlives a test, so its listeners have to be removed.
  const addListener = vi.spyOn(document, 'addEventListener');
  return () => {
    for (const [type, listener] of addListener.mock.calls) {
      document.removeEventListener(type, listener);
    }
    vi.restoreAllMocks();
    vi.useRealTimers();
  };
}
