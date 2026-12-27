// What the database functions in supabase/migrations/005_mathsride_competition_master.sql take and give back.

export type YearLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
export type Difficulty = 'easy' | 'medium' | 'hard';
export type Mascot = 'hop_frog' | 'felix_fox' | 'ollie_owl';
export type ChallengeStatus = 'open' | 'pending_opponent' | 'completed' | 'expired';
export type ReactionSlug = 'good_race' | 'rematch' | 'whoa_fast' | 'high_five';
export type RewardCategory = 'accessory' | 'track_theme' | 'title' | 'confetti' | 'mascot_skin';
export type RewardUnlock = 'stars' | 'streak' | 'challenges_won';

/** The only words riders can send each other. */
export const REACTIONS: Record<ReactionSlug, string> = { good_race: 'Good Race!', rematch: 'Rematch?', whoa_fast: 'Whoa, fast!', high_five: 'High Five!' };

/** A family's own rider. For a real child, id is the same as the id in learner_profiles. */
export interface RiderProfile {
  id: string;
  learner_id: string | null;
  parent_id: string;
  display_handle: string;
  year_level: YearLevel;
  active_mascot: Mascot;
  equipped_skin: string;
  equipped_title: string;
  equipped_track: string;
  equipped_confetti: string;
  total_stars: number;
  total_trophies: number;
  current_streak: number;
  streak_freezes: number;
  last_freeze_used_at: string | null;
  daily_easy_xp: number;
  last_xp_date: string | null;
  is_bot: boolean;
  bot_difficulty_rating: number;
  notifications_enabled: boolean;
  created_at: string;
}

export interface WeeklyLeagueEntry {
  id: string;
  rider_id: string;
  year_level: YearLevel;
  league_bucket_id: string;
  week_start: string;
  weekly_xp: number;
}

/** One row of the public_weekly_leaderboard view. Bots never take a prize place. */
export interface LeaderboardRow {
  display_handle: string;
  active_mascot: Mascot;
  equipped_skin: string;
  equipped_title: string;
  year_level: YearLevel;
  league_bucket_id: string;
  week_start: string;
  weekly_xp: number;
  is_bot: boolean;
}

export interface Rival {
  display_handle: string;
  active_mascot: Mascot;
  equipped_skin: string;
  equipped_title: string;
}

/** One race, as one rider sees it. */
export interface Challenge {
  id: string;
  room_code: string | null;
  year_level: YearLevel;
  topic_slug: string;
  difficulty: Difficulty;
  question_seed: number;
  question_count: 10;
  status: ChallengeStatus;
  created_at: string;
  expires_at: string;
  my_score: number | null;
  my_time_sec: number | null;
  rival_score: number | null;
  rival_time_sec: number | null;
  /** Null until a friend joins the room. */
  rival: Rival | null;
  is_bot_opponent: boolean;
  outcome: 'waiting' | 'won' | 'lost' | 'draw';
  my_reaction: ReactionSlug | null;
  rival_reaction: ReactionSlug | null;
}

/** One row of the challenges table. Database functions turn it into a Challenge, so the app never sees riders' ids. */
export interface ChallengeRow {
  id: string;
  room_code: string | null;
  challenger_id: string;
  opponent_id: string | null;
  year_level: YearLevel;
  topic_slug: string;
  difficulty: Difficulty;
  question_seed: number;
  challenger_score: number | null;
  challenger_time_sec: number | null;
  opponent_score: number | null;
  opponent_time_sec: number | null;
  winner_id: string | null;
  status: ChallengeStatus;
  expires_at: string;
  created_at: string;
}

/** One row of the challenge_reactions table. */
export interface ChallengeReaction {
  id: string;
  challenge_id: string;
  sender_id: string;
  reaction_slug: ReactionSlug;
  created_at: string;
}

export interface Reward {
  id: string;
  slug: string;
  name: string;
  category: RewardCategory;
  unlock_type: RewardUnlock;
  threshold: number;
}

export interface RiderReward {
  rider_id: string;
  reward_id: string;
  unlocked_at: string;
}

export interface CoopGoal {
  id: string;
  scope: 'year_level' | 'family_vault';
  year_level: YearLevel | null;
  parent_id: string | null;
  title: string;
  target_questions: number;
  current_questions: number;
  reward_slug: string;
  week_start: string;
  status: 'active' | 'completed';
}

export interface ParentCustomReward {
  id: string;
  parent_id: string;
  rider_id: string;
  title: string;
  star_threshold: number;
  status: 'active' | 'earned' | 'redeemed';
  earned_at: string | null;
  redeemed_at: string | null;
  created_at: string;
}

export interface NextRewardPreview {
  name: string;
  current: number;
  target: number;
  category: RewardCategory | 'parent_reward';
  unit: RewardUnlock;
  is_parent_reward: boolean;
}

/** What to send to complete_quiz_and_award_rewards. A real child needs the last three as well. */
export interface CompleteQuizArgs {
  p_difficulty: Difficulty;
  p_correct_count: number;
  p_total_questions: number;
  p_challenge_id?: string | null;
  p_time_sec?: number | null;
  p_rider_id?: string;
  p_round_id?: string;
  p_topic_slug?: string;
}

export interface CompleteQuizResult {
  earned_xp: number;
  earned_stars: number;
  new_total_stars: number;
  current_streak: number;
  streak_freezes: number;
  freeze_used: boolean;
  /** Null when the round was not a race. */
  challenge_result: Challenge | { outcome: 'not_counted' } | null;
  newly_unlocked_rewards: Pick<Reward, 'id' | 'slug' | 'name' | 'category'>[];
  newly_earned_parent_rewards: Pick<ParentCustomReward, 'id' | 'title' | 'star_threshold'>[];
  /** Null when everything is unlocked. */
  next_reward_preview: NextRewardPreview | null;
  /** The reply of submit_quiz_score, which the app already uses. Null for a rider without a learner profile. */
  score: Record<string, unknown> | null;
  /** True when this round was already counted. */
  repeat: boolean;
}

export interface QuickMatchRequest {
  rider_id: string;
  topic_slug?: string;
  difficulty?: Difficulty;
}

export type QuickMatchResponse = { challenge: Challenge; is_bot_opponent: boolean } | { error: string };
