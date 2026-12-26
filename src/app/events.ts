import type { Session } from './session';

export type GameEvent =
  | 'move'
  | 'capture'
  | 'king'
  | 'timeout'
  | 'undo'
  | 'redo'
  | 'win'
  | 'draw'
  | 'newGame'
  | 'settings';

export type Listener = (session: Session, event: GameEvent) => void;
