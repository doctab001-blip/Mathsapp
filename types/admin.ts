// The shapes the admin console works with: the tables of migration 015 and what its functions give back.
// The rules themselves are in the database (private.admin_guard). admin/guard.js only decides what to draw.

export type AdminRole = 'super_admin' | 'curriculum_editor' | 'moderator' | 'support_ops';
export type Difficulty = 'easy' | 'medium' | 'hard';
export type Audience = 'all' | 'y1_3' | 'y4_6' | 'y7_9';
export type ModerationStatus = 'cleared' | 'flagged' | 'hidden' | 'banned';
export type ReportStatus = 'open' | 'reviewing' | 'resolved' | 'dismissed';
export type ReportReason = 'wrong_answer' | 'confusing' | 'picture' | 'spelling' | 'other';
export type ExportType = 'analytics' | 'moderation' | 'audit';
type Uuid = string;
type Timestamp = string;
export type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

/** What window.Guard.can answers for the signed-in admin. */
export interface AdminPermissions {
  viewUsers: boolean;
  manageUsers: boolean;
  viewLeaderboard: boolean;
  canModerateLeaderboard: boolean;
  canManageCurriculum: boolean;
  handleReports: boolean;
  viewNotifications: boolean;
  canViewExports: boolean;
  canManageAdmins: boolean;
}

/** admin_me(). It is null for everyone who is not an active admin. */
export interface AdminMe { id: Uuid; email: string; role: AdminRole }

export interface SystemSettings {
  xp_multipliers: Record<Difficulty, number>;
  streak_freeze_cap: number;
  leaderboard_enabled: boolean;
  notifications_enabled: boolean;
}
export type SettingsResult = { [K in keyof SystemSettings]: { value: SystemSettings[K]; updated_at: Timestamp; admin: string | null } };

/** One child, as in lists. nickname is null for moderators. */
export interface LearnerCard {
  id: Uuid;
  nickname: string | null;
  board_name: string;
  handle: string;
  year: number;
  mascot: 'frog' | 'fox' | 'owl';
  is_active: boolean;
  on_leaderboard: boolean;
  board_blocked: boolean;
  total_xp: number;
  weekly_xp: number;
  stars: number;
  streak: number;
  longest_streak: number;
  freezes: number;
  last_active: string | null;
  created_at: Timestamp;
  status: Exclude<ModerationStatus, 'cleared'> | null;
  status_until: Timestamp | null;
}
export interface RoundRow { completed_at: Timestamp; topic_id: string; year_group: number | null; difficulty: Difficulty; correct_count: number; total_questions: number; xp_awarded: number; stars_awarded: number }
export interface ModerationRow { created_at: Timestamp; status: ModerationStatus; expires_at: Timestamp | null; reason: string; admin: string }
export interface LearnerDetail extends LearnerCard { parent_id: Uuid; freeze_cap: number; siblings: LearnerCard[]; rounds: RoundRow[]; moderation: ModerationRow[]; history: AuditRow[] }
export interface LeaderboardRow extends LearnerCard { xp: number; rounds_7d: number; perfect_7d: number }
/** The email is masked here. admin_reveal_email() gives the whole one, and records why. */
export interface FamilyRow { id: Uuid; email: string; created_at: Timestamp; last_seen_at: Timestamp | null; learners: LearnerCard[] }

export interface Page<Row> { total: number; page: number; rows: Row[] }

/** Append-only. */
export interface AuditRow { id: number; created_at: Timestamp; admin: string; action: string; target_table: string; target_id: string; before_state: Json; after_state: Json; reason: string | null; ip: string | null }
export interface AuditResult { actions: string[]; admins: { id: Uuid; name: string }[]; rows: AuditRow[] }

export interface StageRow { stage: 0 | 1 | 2; learners: number; active_7d: number; rounds_7d: number; accuracy_7d: number | null }
export interface Overview { parents: number; learners: number; active_today: number; rounds_7d: number; open_reports: number; flagged: number; stages: StageRow[]; recent: AuditRow[] }

/** A count of null means the topic's own number, which is in "own". */
export interface CurriculumRow { topic_id: string; own: Record<Difficulty, number>; is_enabled: boolean; easy_count: number | null; medium_count: number | null; hard_count: number | null; notes: string | null; updated_at: Timestamp | null; updated_by: string | null; open_reports: number }

/** Written by a browser, so nothing in it can be trusted. */
export interface QuestionSnapshot { prompt?: Json; answer?: Json; options?: Json; tries?: Json; hint?: Json; explain?: Json; visual?: Json }
export interface QuestionReport { id: Uuid; created_at: Timestamp; year_group: number; topic_id: string; difficulty: Difficulty; question_key: string; question_snapshot: QuestionSnapshot; reason: ReportReason; status: ReportStatus; admin_notes: string | null; admin: string | null; resolved_at: Timestamp | null; same_kind: number }

export interface Announcement { id: Uuid; title: string; body: string; audience: Audience; starts_at: Timestamp; ends_at: Timestamp | null; is_active: boolean }
export interface AnnouncementRow extends Announcement { showing: boolean; admin: string | null }

export interface NotificationStats {
  enabled: boolean;
  devices: number;
  types: { type: string; total: number; push: number; email: number; in_app: number; opened: number; failed: number | null }[];
  recent: { sent_at: Timestamp; parent: string; type: string; channel: 'web_push' | 'email' | 'in_app'; failed: boolean; opened_at: Timestamp | null }[];
}

export interface TeamMember { id: Uuid; email: string; role: AdminRole; is_active: boolean; created_at: Timestamp; added_by: string; last_sign_in: Timestamp | null; me: boolean }
export interface ExportJob { id: Uuid; created_at: Timestamp; admin: string; export_type: ExportType; filters: { from: string; to: string }; row_count: number | null; status: 'pending' | 'completed' | 'failed' }

/** live_settings(), curriculum_overrides and announcements as every family's device reads them. */
export interface LiveSettings { topics: Pick<CurriculumRow, 'topic_id' | 'is_enabled' | 'easy_count' | 'medium_count' | 'hard_count'>[]; news: Omit<Announcement, 'is_active'>[]; board: boolean; freezes: number }
