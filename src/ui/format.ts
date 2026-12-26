import type { Mode, Session } from '../app/session';
import { opponentOf, SQUARE_NAMES } from '../core/board';
import { availableSteps, playerOfTurn, QUIET_LIMIT, type GameState } from '../core/game';
import type { GameResult, Piece, Player, Turn } from '../core/types';

const COLOR_NAMES: Readonly<Record<Player, string>> = { red: 'Rot', black: 'Schwarz' };

export function playerName(player: Player, mode: Mode): string {
  if (mode === 'local') return COLOR_NAMES[player];
  return player === 'red' ? 'Du' : 'Computer';
}

/** Name at the beginning of a sentence. */
function subjectName(player: Player, mode: Mode): string {
  return mode === 'computer' && player === 'black' ? 'Der Computer' : playerName(player, mode);
}

export function formatPiece(piece: Piece | null): string {
  if (!piece) return 'leer';
  if (piece.isKing) return piece.owner === 'red' ? 'rote Dame' : 'schwarze Dame';
  return piece.owner === 'red' ? 'roter Stein' : 'schwarzer Stein';
}

/** Remaining time such as "0:42". */
export function formatTime(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/** Notation such as "c3-d4" or "c3xe5xg7". */
export function formatTurn({ steps, isTimeout }: Turn): string {
  const [first] = steps;
  if (!first) return 'Zeit abgelaufen';
  const path = steps.map(({ to, capture }) => `${capture === null ? '-' : 'x'}${SQUARE_NAMES[to]}`);
  return `${SQUARE_NAMES[first.from]}${path.join('')}${isTimeout ? ' (Zeit abgelaufen)' : ''}`;
}

export function formatLogEntry(turn: Turn, index: number, mode: Mode): string {
  return `${playerName(playerOfTurn(index), mode)}: ${formatTurn(turn)}`;
}

export function formatResult({ winner }: GameResult, mode: Mode): string {
  if (!winner) return 'Unentschieden';
  if (mode === 'computer' && winner === 'red') return 'Du hast gewonnen!';
  return `${subjectName(winner, mode)} hat gewonnen!`;
}

export function formatReason({ winner, kind }: GameResult, mode: Mode): string {
  const loser = opponentOf(winner ?? 'red');
  const name = subjectName(loser, mode);
  const isYou = mode === 'computer' && loser === 'red';
  switch (kind) {
    case 'captured':
      return `${name} ${isYou ? 'hast' : 'hat'} keine Steine mehr.`;
    case 'blocked':
      return `${name} ${isYou ? 'kannst' : 'kann'} keinen Stein mehr ziehen.`;
    case 'repetition':
      return 'Dieselbe Stellung kam zum dritten Mal vor.';
    case 'quiet':
      return `${QUIET_LIMIT} Züge in Folge nur mit Damen und ohne Schlagen.`;
  }
}

function formatTask(game: GameState, hasSource: boolean): string {
  if (game.phase === 'chain') return 'Schlage weiter!';
  if (hasSource) return 'Wähle das Ziel.';
  const mustCapture = availableSteps(game).some(({ capture }) => capture !== null);
  return mustCapture ? 'Schlagzwang! Wähle einen Stein.' : 'Wähle einen Stein.';
}

export function formatStatus(
  { game, settings }: Session,
  isComputerTurn: boolean,
  hasSource: boolean,
): string {
  if (game.result) return formatResult(game.result, settings.mode);
  const isLate = game.phase === 'move' && game.turns.at(-1)?.isTimeout === true;
  const notice = isLate ? 'Zeit abgelaufen. ' : '';
  if (isComputerTurn) {
    return `${notice}Der Computer ${game.phase === 'chain' ? 'schlägt weiter' : 'zieht'} …`;
  }
  const name = settings.mode === 'local' ? `${COLOR_NAMES[game.current]}: ` : '';
  return `${notice}${name}${formatTask(game, hasSource)}`;
}
