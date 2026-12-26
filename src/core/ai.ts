import { gridPosition, opponentOf, positionKey, SIZE, SQUARE_COUNT } from './board';
import { availableSteps, type GameState } from './game';
import { completeTurns, legalSteps, type Outcome } from './moves';
import type { Board, Piece, Player, Step } from './types';

export type Difficulty = 'easy' | 'medium' | 'hard';

/** Returns a number in the range [0, 1). */
export type Random = () => number;

interface Level {
  /** Number of turns to look ahead. */
  readonly depth: number;
  /** Positions that may be examined per turn, which limits the thinking time. */
  readonly budget: number;
  readonly noise: number;
}

interface Candidate extends Outcome {
  readonly isRepetition: boolean;
}

const LEVELS: Readonly<Record<Difficulty, Level>> = {
  easy: { depth: 1, budget: Infinity, noise: 60 },
  medium: { depth: 3, budget: Infinity, noise: 0 },
  hard: { depth: 16, budget: 40_000, noise: 0 },
};

const WIN_SCORE = 10_000;
/** Beyond this value a score stands for a forced end of the game. */
const DECIDED = WIN_SCORE / 2;
const MAN = 100;
const KING = 150;
const ADVANCE = 3;
const HOME_ROW = 10;
const CENTRE = 4;
const TRADE = 60;

/** Distance to the nearest edge, from 0 to 3. */
const EDGE_DISTANCES = Array.from({ length: SQUARE_COUNT }, (_, square) => {
  const [column, row] = gridPosition(square);
  return Math.min(column, row, SIZE - 1 - column, SIZE - 1 - row);
});

function rate({ owner, isKing }: Piece, square: number): number {
  if (isKing) return KING + (EDGE_DISTANCES[square] ?? 0) * CENTRE;
  const row = Math.floor(square / 4);
  const advance = owner === 'red' ? SIZE - 1 - row : row;
  // Men on their home row keep the opponent from getting kings.
  return MAN + (advance === 0 ? HOME_ROW : advance * ADVANCE);
}

/** Rates a position from `player`'s view. */
export function evaluate(board: Board, player: Player): number {
  let score = 0;
  let own = 0;
  let opposing = 0;
  board.forEach((piece, square) => {
    if (!piece) return;
    if (piece.owner === player) {
      own += 1;
      score += rate(piece, square);
    } else {
      opposing += 1;
      score -= rate(piece, square);
    }
  });
  // An equal exchange pays off for the side that is ahead.
  return score + (TRADE * (own - opposing)) / Math.max(1, own + opposing);
}

/** Looks ahead with alpha-beta pruning; `player` is to move. */
class Search {
  #budget: number;

  constructor(budget: number) {
    this.#budget = budget;
  }

  get isExhausted(): boolean {
    return this.#budget <= 0;
  }

  score(board: Board, player: Player, depth: number, alpha: number, beta: number): number {
    this.#budget -= 1;
    const steps = legalSteps(board, player);
    // The remaining depth makes quick wins and late defeats preferable.
    if (steps.length === 0) return -WIN_SCORE - depth;
    // Pending captures are always played out, otherwise the rating is misleading.
    const isCapture = steps[0]?.capture !== null;
    if (this.isExhausted || (depth <= 0 && !isCapture)) return evaluate(board, player);

    const opponent = opponentOf(player);
    let best = -Infinity;
    for (const outcome of completeTurns(board, steps)) {
      const floor = Math.max(alpha, best);
      best = Math.max(best, -this.score(outcome.board, opponent, depth - 1, -beta, -floor));
      if (best >= beta) break;
    }
    return best;
  }
}

function shuffle<T>(items: readonly T[], random: Random): T[] {
  return items
    .map((item) => ({ item, order: random() }))
    .sort((a, b) => a.order - b.order)
    .map(({ item }) => item);
}

/** Chooses the steps with which the current player finishes the turn. */
export function chooseTurn(
  state: GameState,
  difficulty: Difficulty,
  random: Random = Math.random,
): readonly Step[] {
  const { board, current, positions } = state;
  const opponent = opponentOf(current);
  // Shuffled, so that equally good turns alternate from game to game.
  let candidates = shuffle(completeTurns(board, availableSteps(state)), random).map(
    (outcome): Candidate => ({
      ...outcome,
      isRepetition: positions.includes(positionKey(outcome.board, opponent)),
    }),
  );

  let best = candidates[0];
  if (!best) throw new Error('No legal turn available');

  const { depth: maxDepth, budget, noise } = LEVELS[difficulty];
  const search = new Search(budget);
  for (let depth = 1; depth <= maxDepth && candidates.length > 1; depth++) {
    let bestScore = -Infinity;
    let favorite: Candidate = best;
    for (const candidate of candidates) {
      // Repeating a position leads to a draw, which is worth 0.
      const score = candidate.isRepetition
        ? 0
        : -search.score(candidate.board, opponent, depth - 1, -Infinity, -bestScore);
      const rated = score + random() * noise;
      if (rated > bestScore) {
        bestScore = rated;
        favorite = candidate;
      }
    }
    // An interrupted pass has not compared all turns and is discarded.
    if (search.isExhausted) break;
    best = favorite;
    candidates = [favorite, ...candidates.filter((candidate) => candidate !== favorite)];
    if (Math.abs(bestScore) >= DECIDED) break;
  }
  return best.steps;
}
