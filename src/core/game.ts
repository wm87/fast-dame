import { applyStep, countPieces, createInitialBoard, opponentOf, positionKey } from './board';
import { jumpsFrom, legalSteps } from './moves';
import type { Board, GameResult, Player, Route, Step, Turn } from './types';

/** In a chain, the piece that has just captured must capture again. */
export type Phase = 'move' | 'chain' | 'over';

/** Turns of both players together, only with kings and without a capture, until a draw. */
export const QUIET_LIMIT = 50;
const REPETITION_LIMIT = 3;

export interface GameState {
  readonly phase: Phase;
  readonly board: Board;
  readonly current: Player;
  /** All turns so far. During a chain the last one is still incomplete. */
  readonly turns: readonly Turn[];
  /** Positions since the last capture or move of a man, used to detect draws. */
  readonly positions: readonly string[];
  readonly result: GameResult | null;
}

export function createGame(): GameState {
  return {
    phase: 'move',
    board: createInitialBoard(),
    current: 'red',
    turns: [],
    positions: [],
    result: null,
  };
}

/** Red begins and the players alternate, so the index tells whose turn it was. */
export function playerOfTurn(index: number): Player {
  return index % 2 === 0 ? 'red' : 'black';
}

export function lastStep({ turns }: GameState): Step | null {
  return turns.at(-1)?.steps.at(-1) ?? null;
}

/** Square of the piece that must go on capturing, or null. */
export function chainSquare(state: GameState): number | null {
  return state.phase === 'chain' ? (lastStep(state)?.to ?? null) : null;
}

export function availableSteps(state: GameState): Step[] {
  if (state.phase === 'over') return [];
  const square = chainSquare(state);
  return square === null ? legalSteps(state.board, state.current) : jumpsFrom(state.board, square);
}

/** Result for the player who is about to move, or null if the game goes on. */
function getResult(board: Board, current: Player, positions: readonly string[]): GameResult | null {
  const winner = opponentOf(current);
  if (countPieces(board, current) === 0) return { winner, kind: 'captured' };
  if (legalSteps(board, current).length === 0) return { winner, kind: 'blocked' };

  const position = positions.at(-1);
  const occurrences = positions.filter((other) => other === position).length;
  if (occurrences >= REPETITION_LIMIT) return { winner: null, kind: 'repetition' };
  // The first entry is the position before the quiet turns.
  if (positions.length > QUIET_LIMIT) return { winner: null, kind: 'quiet' };
  return null;
}

/** Passes the turn on. A quiet turn could be undone by moving back. */
function endTurn(state: GameState, isQuiet: boolean): GameState {
  const { board, turns } = state;
  const current = opponentOf(state.current);
  const positions = [...(isQuiet ? state.positions : []), positionKey(board, current)];
  const result = getResult(board, current, positions);
  return { phase: result ? 'over' : 'move', board, current, turns, positions, result };
}

/** Moves or captures. If the piece can capture again, the turn continues. */
export function playStep(state: GameState, { from, to }: Route): GameState {
  const step = availableSteps(state).find((other) => other.from === from && other.to === to);
  if (!step) throw new Error(`Illegal step from ${from} to ${to} in phase "${state.phase}"`);

  const isChained = state.phase === 'chain';
  const previous = isChained ? (state.turns.at(-1)?.steps ?? []) : [];
  const turns = [
    ...(isChained ? state.turns.slice(0, -1) : state.turns),
    { steps: [...previous, step], isTimeout: false },
  ];
  const board = applyStep(state.board, step);
  if (step.capture !== null && jumpsFrom(board, to).length > 0) {
    return { ...state, phase: 'chain', board, turns };
  }
  const isQuiet = step.capture === null && state.board[from]?.isKing === true;
  return endTurn({ ...state, board, turns }, isQuiet);
}

/** Ends the turn because the time is up. Captures already made remain valid. */
export function playTimeout(state: GameState): GameState {
  if (state.phase === 'over') throw new Error('The game is already over');
  const isChained = state.phase === 'chain';
  const steps = isChained ? (state.turns.at(-1)?.steps ?? []) : [];
  const turns = [
    ...(isChained ? state.turns.slice(0, -1) : state.turns),
    { steps, isTimeout: true },
  ];
  return endTurn({ ...state, turns }, !isChained);
}

export function playTurn(state: GameState, { steps, isTimeout }: Turn): GameState {
  if (state.phase === 'chain') throw new Error('The previous turn is incomplete');
  const next = steps.reduce<GameState>((game, step) => playStep(game, step), state);
  if (!isTimeout) return next;
  if (steps.length > 0 && next.phase !== 'chain') throw new Error('The turn is already complete');
  return playTimeout(next);
}

/** Rebuilds a game from its turns and throws if one of them is illegal. */
export function replay(turns: readonly Turn[]): GameState {
  return turns.reduce<GameState>((game, turn) => playTurn(game, turn), createGame());
}
