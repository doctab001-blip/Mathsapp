// What the database functions in supabase/migrations/007_repair_garage.sql take and give back.
import type { CompleteQuizArgs, CompleteQuizResult, Difficulty, ParentCustomReward, Reward, YearLevel } from './competition';

export type RepairStatus = 'pending' | 'fixed';

/** One question, as questions/core.js makes it. Kept whole, so the child gets the very same one again. */
export interface QuestionPayload {
  prompt: string;
  answer: string;
  /** Answers to tap. Without them the child types a number. */
  options?: string[];
  hint: string | string[];
  explain: string;
  skill: string;
  visual?: { t: string; [key: string]: unknown };
  help?: { t: string; [key: string]: unknown };
  pictures?: boolean;
  pre?: string;
  unit?: string;
  point?: boolean;
  minus?: boolean;
}

/** One row of repair_garage_items. A rider has at most 5 that are pending. */
export interface RepairGarageItem {
  id: string;
  rider_id: string;
  year_level: YearLevel;
  topic_slug: string;
  difficulty: Difficulty;
  question_payload: QuestionPayload;
  miss_count: number;
  next_review_at: string;
  status: RepairStatus;
  created_at: string;
}

/** What to send to save_missed_question. It gives back the item's id. */
export interface SaveMissedQuestionArgs {
  p_rider_id: string;
  p_topic_slug: string;
  p_difficulty: Difficulty;
  p_question: QuestionPayload;
}

/** What my_garage gives back. */
export interface Garage {
  items: Omit<RepairGarageItem, 'rider_id' | 'status' | 'created_at'>[];
  /** False once today's 15 stars are given. */
  bonus_ready: boolean;
  fixed_today: number;
}

/** What answer_repair_item gives back. */
export interface RepairAnswerResult {
  /** False if the question was not due or was already answered. */
  counted: boolean;
  status: RepairStatus | null;
  next_review_at: string | null;
  bonus_stars: 0 | 15;
  new_total_stars: number;
  newly_unlocked_rewards: Pick<Reward, 'id' | 'slug' | 'name' | 'category'>[];
  newly_earned_parent_rewards: Pick<ParentCustomReward, 'id' | 'title' | 'star_threshold'>[];
}

/** complete_quiz_with_hints: the usual round, and on how many questions the bulb was opened. */
export type CompleteQuizWithHintsArgs = CompleteQuizArgs & { p_hints_used: number };
/** hint_xp is what the hints took off. It is missing when nothing was. */
export type CompleteQuizWithHintsResult = CompleteQuizResult & { hint_xp?: number };
