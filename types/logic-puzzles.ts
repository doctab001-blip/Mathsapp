// The shapes used by logic-puzzles.js and logic-card.js, and by the database function in supabase/migrations/010_brain_puzzles.sql.
import type { CompleteQuizWithDetourArgs, CompleteQuizWithDetourResult } from './smart-detour';

export type PuzzleDomain = 'matrix' | 'balance_scale' | 'spatial_rotate' | 'odd_one_out';
/** 'checkpoint' comes halfway through a round, 'final' after the last question. */
export type PuzzleSlot = 'checkpoint' | 'final';
export type PuzzleIcon = 'star' | 'triangle' | 'circle' | 'square';

export type PuzzleVisual =
  /** The missing number is null. */
  | { t: 'matrix'; cols: 2 | 3; look: 'dots' | 'blocks' | 'numbers'; colour?: 'teal' | 'coral' | 'lilac'; cells: (number | null)[] }
  /** A number in place of an icon is a weight. */
  | { t: 'balance'; scales: boolean; ask: PuzzleIcon; lines: { left: [icon: PuzzleIcon | number, count: number, sign: '+' | '−' | '×'][]; right: number }[] }
  /** Rows of squares, such as 'X.|XO'. O is the gold square to follow. turn counts quarter turns clockwise. */
  | { t: 'spatial'; shape: string; mirror: 'upright' | 'flat' | null; turn: 1 | 2 | 3 | null };

export interface LogicPuzzle {
  /** Never a maths question, so it never counts in the maths score. */
  type: 'logic';
  domain: PuzzleDomain;
  slot: PuzzleSlot;
  year: number;
  prompt: string;
  /** Null when the four options are the picture. */
  visual: PuzzleVisual | null;
  /** Four different options. A number, or the code of a picture. */
  options: string[];
  answer: string;
  /** The "Aha!" rule, 15 words at most. */
  explanation: string;
}
export type GenerateLogicPuzzle = (yearLevel: number, slot: PuzzleSlot, rand?: () => number) => LogicPuzzle;

/** One round's puzzles. Plain data, kept with the round. */
export interface BrainState {
  puzzle: LogicPuzzle | null;
  picked: string | null;
  solved: number;
  seen: PuzzleSlot[];
  since: number;
}

/** complete_quiz_with_puzzles: the usual round, whether the detour was finished, and how many puzzles were solved. */
export type CompleteQuizWithPuzzlesArgs = CompleteQuizWithDetourArgs & { p_puzzles_solved: number; p_detour: boolean };
/** Both are missing for a race, or for a child who is resting. */
export type CompleteQuizWithPuzzlesResult = CompleteQuizWithDetourResult & {
  puzzle_stars?: number;
  /** What is left of the day's 100 puzzle stars. */
  puzzle_stars_left?: number;
};
