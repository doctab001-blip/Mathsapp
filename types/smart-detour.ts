// The shapes used by smart-detour.js and questions/detours.js, and by the database function in supabase/migrations/009_smart_detour.sql.
import type { CompleteQuizWithHintsArgs, CompleteQuizWithHintsResult, QuestionPayload } from './repair-garage';

export type DetourState = 'main' | 'detour_prompt' | 'detour_active' | 'detour_complete';

/** One entry of questions/detours.js. */
export interface SkillDependency {
  /** The easier topic. Always an id that exists in questions/. */
  prereq: string;
  /** What the buddy says. */
  detour_prompt: string;
  /** Only these sub-skills of the easier topic's Easy level. Without it, all of them. */
  skills?: string[];
}
export type SkillDependencyMap = Record<string, SkillDependency>;

/** One round's detour. Plain data, kept with the round. */
export interface SmartDetour {
  state: DetourState;
  /** The topic of the round. */
  topic: string;
  /** Questions missed in a row, with both tries wrong. */
  misses: number;
  /** True once it was offered. It is never offered twice in a round. */
  offered: boolean;
  answered: number;
  completed: boolean;
  /** When the round was paused, in milliseconds. 0 when it is not. */
  pausedAt: number;
}

export interface SmartDetourApi {
  fresh(topic: string): SmartDetour;
  /** True when it is time to offer the detour. */
  registerMainAnswer(d: SmartDetour, missed: boolean, now: number): boolean;
  startDetour(d: SmartDetour): void;
  /** Gives back how long the round was paused, in milliseconds. */
  skipDetour(d: SmartDetour, now: number): number;
  registerDetourAnswer(d: SmartDetour): DetourState;
  /** Gives back how long the round was paused, in milliseconds. */
  resumeMainQuiz(d: SmartDetour, now: number): number;
  questions(topic: string, rand?: () => number): (QuestionPayload & { topic: string })[];
}

/** complete_quiz_with_detour takes the same as complete_quiz_with_hints. */
export type CompleteQuizWithDetourArgs = CompleteQuizWithHintsArgs;
/** detour_xp is what the detour added. It is missing when nothing was. */
export type CompleteQuizWithDetourResult = CompleteQuizWithHintsResult & { detour_xp?: 10 };
