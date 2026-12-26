import { SQUARE_COUNT } from '../core/board';
import { replay } from '../core/game';
import type { Player, Step, Turn } from '../core/types';
import { TIME_LIMITS, type Session, type Settings } from './session';

const STORAGE_KEY = 'fast-dame';
const VERSION = 1;

type Data = Record<string, unknown>;

function isData(value: unknown): value is Data {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isSquare(value: unknown): value is number {
  return Number.isInteger(value) && Number(value) >= 0 && Number(value) < SQUARE_COUNT;
}

function isStep(value: unknown): value is Step {
  return (
    isData(value) &&
    isSquare(value.from) &&
    isSquare(value.to) &&
    (value.capture === null || isSquare(value.capture))
  );
}

function isTurn(value: unknown): value is Turn {
  if (!isData(value) || typeof value.isTimeout !== 'boolean') return false;
  const { steps, isTimeout } = value;
  return Array.isArray(steps) && steps.every(isStep) && (steps.length > 0 || isTimeout);
}

function isTurnList(value: unknown): value is Turn[] {
  return Array.isArray(value) && value.every(isTurn);
}

function isCount(value: unknown): value is number {
  return Number.isSafeInteger(value) && Number(value) >= 0;
}

function isScore(value: unknown): value is Record<Player, number> {
  return isData(value) && isCount(value.red) && isCount(value.black);
}

function isSettings(value: unknown): value is Settings {
  return (
    isData(value) &&
    (value.mode === 'computer' || value.mode === 'local') &&
    (value.difficulty === 'easy' || value.difficulty === 'medium' || value.difficulty === 'hard') &&
    TIME_LIMITS.some((limit) => limit === value.timeLimit) &&
    typeof value.sound === 'boolean'
  );
}

/** Restores a saved session and returns null if it is damaged or outdated. */
export function parseSession(text: string): Session | null {
  try {
    const data: unknown = JSON.parse(text);
    if (!isData(data) || data.version !== VERSION) return null;
    const { turns, undone, settings, score } = data;
    if (!isTurnList(turns) || !isTurnList(undone)) return null;
    if (!isSettings(settings) || !isScore(score)) return null;

    // Replaying throws on every illegal turn, including those taken back.
    if (undone.length > 0) replay([...turns, ...undone]);
    return { game: replay(turns), settings, score, undone };
  } catch {
    return null;
  }
}

/** The turns are sufficient, because every position follows from them. */
export function serializeSession({ game, settings, score, undone }: Session): string {
  return JSON.stringify({ version: VERSION, turns: game.turns, undone, settings, score });
}

export function loadSession(): Session | null {
  try {
    const text = localStorage.getItem(STORAGE_KEY);
    return text === null ? null : parseSession(text);
  } catch {
    // Storage can be blocked by browser settings; the game works without it.
    return null;
  }
}

export function saveSession(session: Session): void {
  try {
    localStorage.setItem(STORAGE_KEY, serializeSession(session));
  } catch {
    // Storage can be full or blocked; the game works without it.
  }
}
