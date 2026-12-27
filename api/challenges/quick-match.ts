// POST /api/challenges/quick-match: finds a race straight away, against a real rider's run or a bot's.
//
// The app is not a Next.js app, so this is a plain Vercel function at the same address. It holds no secret key.
// It passes the parent's own sign-in to the database, where quick_match_challenge() checks that the rider is
// theirs, looks for a run from the last 24 hours, and otherwise works out a bot's score and time.
import type { Challenge, Difficulty, QuickMatchResponse } from '../../types/competition';

declare const process: { env: Record<string, string | undefined> };

// Public values, the same as in config.js. tests/quick-match.js checks that they match.
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://tyiugvpbfswcweojxqhj.supabase.co';
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_S4NgAVhSvWESVtPavXd2ig_tAcHTHhA';

// The website itself, and the iPhone and Android apps, which load their pages from the device.
const ORIGINS = ['https://mathsride.com', 'https://www.mathsride.com', 'capacitor://localhost', 'https://localhost'];
const LEVELS: readonly Difficulty[] = ['easy', 'medium', 'hard'];
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

const headers = (request: Request): Record<string, string> => {
  const origin = request.headers.get('origin') || '';
  return { 'cache-control': 'no-store', vary: 'Origin', ...(ORIGINS.includes(origin) ? { 'access-control-allow-origin': origin } : {}) };
};
const reply = (request: Request, status: number, body: QuickMatchResponse) => Response.json(body, { status, headers: headers(request) });

export function OPTIONS(request: Request): Response {
  return new Response(null, { status: 204, headers: { ...headers(request), 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'authorization, content-type', 'access-control-max-age': '86400' } });
}

export async function POST(request: Request): Promise<Response> {
  const auth = request.headers.get('authorization') || '';
  if (!/^Bearer \S+$/.test(auth)) return reply(request, 401, { error: 'not_signed_in' });

  let body: Record<string, unknown> | null;
  try { body = await request.json(); } catch { body = null; }
  const { rider_id: rider, topic_slug: topic, difficulty } = body ?? {};
  if (typeof rider !== 'string' || !UUID.test(rider) || (topic != null && typeof topic !== 'string') || (difficulty != null && !LEVELS.includes(difficulty as Difficulty))) return reply(request, 400, { error: 'bad_request' });

  let answer: Response;
  try {
    answer = await fetch(`${SUPABASE_URL}/rest/v1/rpc/quick_match_challenge`, {
      method: 'POST',
      headers: { apikey: SUPABASE_KEY, authorization: auth, 'content-type': 'application/json' },
      body: JSON.stringify({ p_rider_id: rider, p_topic_slug: topic ?? null, p_difficulty: difficulty ?? null }),
      signal: AbortSignal.timeout(8000),
    });
  } catch { return reply(request, 503, { error: 'unavailable' }); }

  const data = await answer.json().catch(() => null) as (Challenge & { message?: string }) | null;
  if (answer.ok && data) return reply(request, 200, { challenge: data, is_bot_opponent: data.is_bot_opponent });
  if (answer.status === 401) return reply(request, 401, { error: 'not_signed_in' });
  if (data?.message === 'rider_not_found') return reply(request, 403, { error: 'rider_not_found' });
  if (data?.message === 'bad_topic') return reply(request, 400, { error: 'bad_topic' });
  console.error('quick_match_challenge failed', answer.status, data?.message);
  return reply(request, 503, { error: 'unavailable' });
}
