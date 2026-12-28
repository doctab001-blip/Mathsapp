// The shapes for the times tables trainer, the Starting Check and the parent progress page.
// The tables and the function are in supabase/migrations/011_wave1_fluency_diagnostics.sql.
import type { YearLevel } from './competition';

// ---------- Times tables ----------

export type MtcMode = 'sprint' | 'mtc_check' | 'mtc_calm' | 'quiz';

/** One row of fact_attempts. */
export interface FactAttempt {
  id: string;
  rider_id: string;
  /** 2 to 12, in the order the child saw them. */
  factor_a: number;
  factor_b: number;
  correct: boolean;
  response_ms: number;
  mode: MtcMode;
  created_at: string;
}

export interface MtcFactAttemptInput {
  /** 2 to 12. The database refuses the whole run if a factor is missing or outside this. */
  factor_a: number;
  factor_b: number;
  correct: boolean;
  /** Never below 0. The database rounds it and keeps it between 0 and 600000. When time runs out in mtc_check, send MTC_LIMIT_MS and correct: false. */
  response_ms: number;
}

export interface RecordMtcRunPayload {
  rider_id: string;
  mode: Extract<MtcMode, 'mtc_check' | 'mtc_calm' | 'sprint'>;
  /** At most MTC_BATCH_MAX. A sprint with more answers is sent in parts. */
  attempts: MtcFactAttemptInput[];
  /** Made by the app for each run, or for each part of a long one. A run sent twice with the same id counts once. */
  run_id?: string;
}

/** What to send to record_mtc_run_attempts. */
export interface RecordMtcRunArgs {
  p_rider_id: RecordMtcRunPayload['rider_id'];
  p_mode: RecordMtcRunPayload['mode'];
  p_attempts: RecordMtcRunPayload['attempts'];
  p_run_id?: string;
}

/** What record_mtc_run_attempts gives back. */
export interface RecordMtcRunResult {
  inserted_count: number;
}

export const MTC_BATCH_MAX = 25;
export const MTC_LIMIT_MS = 6000;
export const FACT_FAST_MS = 3000;

/** One question from mtc-generator.js. */
export interface MtcQuestion {
  index: number;
  factorA: number;
  factorB: number;
  answer: number;
  isWeightedHard: boolean;
}

/** The trainer's four choices. Weak Tables is calm practice on chosen facts, so it is saved as mtc_calm. */
export type TrainerMode = 'sprint' | 'mtc_check' | 'mtc_calm' | 'weak_tables';

/**
 * How a square of the heatmap is coloured.
 * fast: right in under 3 seconds. slow: right in 3 to 6. timed_out: right but over 6, or the clock ran out in mtc_check. missed: any other wrong answer.
 */
export type FactStatus = 'fast' | 'slow' | 'timed_out' | 'missed';

/** One square of the heatmap. 6 × 7 and 7 × 6 share one, with the smaller number first. */
export interface FactHeatmapCell {
  low: number;
  high: number;
  attempts: number;
  /** null when it has not been tried yet. */
  status: FactStatus | null;
}

// ---------- Starting Check ----------

/** One row of placement_checks. */
export interface PlacementCheck {
  id: string;
  rider_id: string;
  /** Only a suggestion. The child's real year stays in learner_profiles. */
  recommended_year: YearLevel;
  /** 8 to 12. */
  questions_asked: number;
  unsure_count: number;
  /** 0 to 100. For working out the suggestion only, never shown as a mark. */
  score_pct: number;
  /** Topic ids from questions/, at most 12. */
  weak_slugs: string[];
  /** The year the child or parent chose in the end. The app can change only this one later. */
  accepted_year: YearLevel | null;
  completed_at: string;
}

/** Foundation is Years 1 to 3, Explorer 4 to 6, Mastery 7 to 9. */
export type StartingTrack = 'foundation' | 'explorer' | 'mastery';

/** "Unsure" is an answer of its own, and never counts as wrong. */
export type PlacementAnswer = 'correct' | 'incorrect' | 'unsure';

/** What computePlacementResult() in placement-check.js gives back. */
export interface PlacementSuggestion {
  track: StartingTrack;
  recommendedYear: YearLevel;
  questionsAsked: number;
  unsureCount: number;
  /** Saved, but never shown to the child or parent. */
  scorePct: number;
  /** Topics that were wrong or "Unsure", at most 4. */
  weakSlugs: string[];
  /** 3 topics to start with. */
  starterSlugs: string[];
}

// ---------- Parent progress page ----------

/** One offer of a Smart Detour, as saved in detour_events. */
export interface DetourEvent {
  id: string;
  rider_id: string;
  topic_slug: string;
  prereq_slug: string;
  completed: boolean;
  created_at: string;
}

/** One topic under Strengths or Needs work. Maths answers only, never the brain puzzles. */
export interface TopicAccuracy {
  topic_slug: string;
  /** 0 to 100. */
  math_accuracy: number;
  questions: number;
  correct: number;
}

/** One fact on the parent page. low is the smaller number, so 6 × 7 and 7 × 6 are one fact. */
export interface ParentFactCell {
  low: number;
  high: number;
  attempts: number;
  correct: number;
  avg_ms: number;
  status: 'fast' | 'slow' | 'needs_work';
}

/** What summarize() in parent-progress.js gives back for one child. low_sample shows the friendly "just getting started" words. */
export interface RiderProgress {
  total_questions: number;
  low_sample: boolean;
  strengths: TopicAccuracy[];
  needs_work: TopicAccuracy[];
  facts: ParentFactCell[];
  weak_facts: ParentFactCell[];
  detours: { offered: number; completed: number; recent_prereq_slugs: string[] };
  latest_placement: Pick<PlacementCheck, 'recommended_year' | 'accepted_year' | 'completed_at'> | null;
  /** A bonus. Kept apart from math_accuracy. */
  puzzle_stars_7d: number;
}
