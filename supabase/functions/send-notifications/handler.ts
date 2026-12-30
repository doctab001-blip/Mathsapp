// Sends the reminders that are due this hour. The database decides who gets what and writes the log
// (claim_due_notifications). This function only delivers: browser push first, then email.
// The hourly job in the migration calls it with the x-reminder-secret header.
import { createClient } from '@supabase/supabase-js';
import webpush from 'web-push';
import { Buffer } from 'node:buffer';

// web-push expects Buffer to be available everywhere, which not every runtime does.
(globalThis as { Buffer?: unknown }).Buffer ??= Buffer;

type Device = { endpoint: string; keys: { p256dh: string; auth: string } };
type Child = { name: string; year: number; rounds: number; accuracy: number | null; xp: number; rank: number | null; streak: number };
type Notice = { id: string; type: string; title: string; body: string; email: string | null; devices: Device[] | null; digest: Child[] | null };

// A value set on the function wins. The rest come from the database's Vault (migration 003).
let vault: Record<string, string> = {}, vaultAt = 0, reading: Promise<void> | null = null;
const env = (name: string) => Deno.env.get(name) || vault[name] || '';
const secretKey = () => { try { return JSON.parse(env('SUPABASE_SECRET_KEYS')).default as string; } catch { return ''; } };
const site = () => env('SITE_URL').replace(/\/+$/, '');
const support = 'vitalcaredx@gmail.com';
const LIMIT = 500;

// Only real push services, so a made-up address cannot make this server call somewhere else.
const PUSH_HOSTS = /(^|\.)(fcm\.googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)$/;
const isPushService = (address: string) => { try { const u = new URL(address); return u.protocol === 'https:' && PUSH_HOSTS.test(u.hostname); } catch { return false; } };

const same = async (a: string, b: string) => {
  const hash = async (s: string) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
  const [x, y] = await Promise.all([hash(a), hash(b)]);
  return x.reduce((d, v, i) => d | (v ^ y[i]), 0) === 0;
};

// 'sent', 'gone' (the browser has cancelled it) or 'failed'.
async function push(device: Device, notice: Notice): Promise<'sent' | 'gone' | 'failed'> {
  if (!isPushService(device.endpoint)) return 'gone';
  try {
    const r = webpush.generateRequestDetails(device, JSON.stringify({ id: notice.id, title: notice.title, body: notice.body }), {
      vapidDetails: { subject: env('VAPID_SUBJECT'), publicKey: env('VAPID_PUBLIC_KEY'), privateKey: env('VAPID_PRIVATE_KEY') }, TTL: 3 * 3600, urgency: 'normal',
    });
    const headers = new Headers(r.headers as Record<string, string>); headers.delete('Content-Length');
    const res = await fetch(r.endpoint, { method: 'POST', headers, body: r.body as unknown as BodyInit, redirect: 'manual', signal: AbortSignal.timeout(10_000) });
    await res.body?.cancel();
    return res.ok ? 'sent' : res.status === 404 || res.status === 410 ? 'gone' : 'failed';
  } catch (e) { console.error('push failed', (e as Error).message); return 'failed'; }
}

const safe = (s: unknown) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const summary = (c: Child) => c.rounds === 0
  ? ['No rounds this week. A fresh week starts tomorrow.']
  : [`${count(c.rounds, 'round')} finished`, `${c.accuracy}% right first time`, `${c.xp} XP this week`, ...(c.streak ? [`${c.streak}-day streak`] : []), ...(c.rank ? [`Number ${c.rank} in Year ${c.year} on the leaderboard this week`] : [])];

type Mail = { subject: string; text: string; html: string };
type AccountMail = { id: string; kind: 'consent' | 'closing'; email: string; closes_on: string | null };

function letter(n: Notice): Mail {
  const off = `You can change or stop these emails in the app, under Parent Centre: ${site()}/#/grown-ups`;
  const parts = n.digest?.map((c) => ({ head: `${c.name}, Year ${c.year}`, lines: summary(c) })) ?? [{ head: '', lines: [n.body] }];
  return {
    subject: n.title,
    text: [...parts.map((p) => [p.head, ...p.lines].filter(Boolean).join('\n')), site(), off].join('\n\n'),
    html: `<div style="font:16px/1.5 sans-serif;color:#1D3461;max-width:520px"><h1 style="font-size:22px">${safe(n.title)}</h1>${parts.map((p) => `${p.head ? `<h2 style="font-size:18px">${safe(p.head)}</h2>` : ''}${p.lines.map((l) => `<p style="margin:4px 0">${safe(l)}</p>`).join('')}`).join('')}<p><a href="${safe(site())}" style="display:inline-block;margin:16px 0;padding:12px 22px;border-radius:12px;background:#0B7A75;color:#fff;text-decoration:none">Open MathsRide</a></p><p style="font-size:13px;color:#5A6E8A">You can change or stop these emails in the app, under <a href="${safe(site())}/#/grown-ups">Parent Centre</a>.</p></div>`,
  };
}

// A record of the parent's consent, and the warning before an unused account is deleted.
function accountLetter(m: AccountMail): Mail {
  const remove = `Open the app, go to the Parent Centre and choose Delete account. Or write to ${support} from this email address and we will do it for you.`;
  const day = m.closes_on && new Date(m.closes_on).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const [subject, lines] = m.kind === 'consent'
    ? ['You agreed to a MathsRide account', [
        'Thank you for making a MathsRide account. You told us you are the child’s parent or guardian and agreed to our privacy policy. This email is your record of that.',
        'We store your email address, a scrambled password, your time zone, your reminder settings and messages, when you agreed, and when the account was last used. If you turn on notifications, we also store an address for that browser. For each child we store a first name or nickname, a made-up name for the leaderboard, school year, scores, stars, skills practised and days played.',
        'We use this to save progress, show scores and streaks, and send the reminders you choose. A child is on the leaderboard only after someone ticks the box in the settings of your account, and other people see only the made-up name.',
        `You can change your mind at any time. Deleting the account ends your consent and removes everything about you and your children. ${remove}`,
        `Our privacy policy: ${site()}/#/privacy`,
        `If you did not make this account, please write to ${support} and we will delete it.`,
      ]]
    : ['Your MathsRide account will be deleted', [
        `Nobody has used your account for 11 months. To protect your family’s information, we will delete the account and your children’s progress on or after ${day}.`,
        'To keep it, open the app while signed in before then. You don’t need to do anything else.',
        `To delete it sooner: ${remove}`,
      ]];
  return { subject: subject as string, text: [...lines as string[], site()].join('\n\n'), html: `<div style="font:16px/1.5 sans-serif;color:#1D3461;max-width:520px"><h1 style="font-size:22px">${safe(subject)}</h1>${(lines as string[]).map((l) => `<p>${safe(l)}</p>`).join('')}<p><a href="${safe(site())}">Open MathsRide</a></p></div>` };
}

async function mail(to: string | null, key: string, content: Mail) {
  if (!env('RESEND_API_KEY') || !env('EMAIL_FROM') || !to) return false;
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST', signal: AbortSignal.timeout(10_000),
      headers: { Authorization: `Bearer ${env('RESEND_API_KEY')}`, 'Content-Type': 'application/json', 'Idempotency-Key': key },
      body: JSON.stringify({ from: env('EMAIL_FROM'), to: [to], ...content }),
    });
    if (!res.ok) console.error('email failed', res.status); await res.body?.cancel();
    return res.ok;
  } catch (e) { console.error('email failed', (e as Error).message); return false; }
}

export async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') return new Response('POST only', { status: 405 });
  const db = createClient(env('SUPABASE_URL'), secretKey() || env('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });
  // Read again at most once a minute, so strangers calling this address cannot keep the database busy.
  // Calls that arrive during a read wait for it.
  if (Date.now() - vaultAt > 60_000) {
    vaultAt = Date.now();
    reading = (async () => {
      const { data, error } = await db.rpc('function_settings');
      if (error) console.error('settings not read', error.message); else vault = data as Record<string, string>;
    })();
  }
  await reading;
  if (!env('REMINDER_SECRET') || !(await same(req.headers.get('x-reminder-secret') ?? '', env('REMINDER_SECRET')))) return new Response('Not allowed', { status: 401 });

  const total = { web_push: 0, email: 0, in_app: 0 };

  const deliver = async (n: Notice) => {
    const results = await Promise.all((n.devices ?? []).map(async (d) => ({ d, result: await push(d, n) })));
    const gone = results.filter((r) => r.result === 'gone').map((r) => r.d.endpoint);
    if (gone.length) await db.from('push_subscriptions').delete().in('endpoint', gone);
    const channel = results.some((r) => r.result === 'sent') ? 'web_push' : (await mail(n.email, n.id, letter(n))) ? 'email' : 'in_app';
    total[channel]++;
    // Record how it really went. Every notice also shows under the bell in the app.
    const { error } = await db.from('notification_logs').update({ channel }).eq('id', n.id);
    if (error) console.error('log failed', error.message);
  };

  for (let round = 0; round < 20; round++) {
    const { data, error } = await db.rpc('claim_due_notifications', { p_limit: LIMIT });
    if (error) { console.error(error.message); return Response.json({ error: 'Could not read the reminders', ...total }, { status: 500 }); }
    const due = data as Notice[];
    for (let i = 0; i < due.length; i += 10) await Promise.all(due.slice(i, i + 10).map(deliver));
    if (due.length < LIMIT) break;
  }

  const account = await db.rpc('account_emails_due');
  if (account.error) { console.error(account.error.message); return Response.json({ error: 'Could not read the account emails', ...total }, { status: 500 }); }
  let sent = 0;
  for (const m of account.data as AccountMail[]) {
    if (!(await mail(m.email, `${m.kind}-${m.id}-${m.closes_on ?? ''}`, accountLetter(m)))) continue;
    const { error } = await db.rpc('account_email_sent', { p_id: m.id, p_kind: m.kind });
    if (error) console.error('account email not marked', error.message); else sent++;
  }
  return Response.json({ ...total, account: sent });
}
