// Checks what the reminder function sends, with pretend push and email services.
// Run: deno run -A --config supabase/functions/send-notifications/deno.json tests/notifications.ts
import { handler } from '../supabase/functions/send-notifications/handler.ts';
import webpush from 'web-push';
import crypto from 'node:crypto';
import { Buffer } from 'node:buffer';
const check = (ok: unknown, what: string) => { if (!ok) { console.error('FAIL ' + what); Deno.exit(1); } console.log('  ok  ' + what); };

const vapid = webpush.generateVAPIDKeys(), browser = crypto.createECDH('prime256v1'); browser.generateKeys(); const auth = crypto.randomBytes(16);
const device = (endpoint: string) => ({ endpoint, keys: { p256dh: browser.getPublicKey('base64url'), auth: auth.toString('base64url') } });
for (const [k, v] of Object.entries({ SUPABASE_URL: 'https://db.test', SUPABASE_SERVICE_ROLE_KEY: 'service', SUPABASE_SECRET_KEYS: '', REMINDER_SECRET: 'let-me-in', VAPID_PUBLIC_KEY: vapid.publicKey, VAPID_PRIVATE_KEY: vapid.privateKey, VAPID_SUBJECT: 'mailto:help@example.com', RESEND_API_KEY: 'mailkey', SITE_URL: 'https://maths.example/' })) Deno.env.set(k, v);

// Undoes the push encryption the way a browser does (RFC 8291).
const open = (body: Buffer) => {
  const salt = body.subarray(0, 16), n = body[20], from = body.subarray(21, 21 + n), hk = (ikm: Buffer, s: Buffer, info: Buffer, len: number) => Buffer.from(crypto.hkdfSync('sha256', ikm, s, info, len));
  const ikm = hk(browser.computeSecret(from), auth, Buffer.concat([Buffer.from('WebPush: info\0'), browser.getPublicKey(), from]), 32);
  const key = hk(ikm, salt, Buffer.from('Content-Encoding: aes128gcm\0'), 16), nonce = hk(ikm, salt, Buffer.from('Content-Encoding: nonce\0'), 12), data = body.subarray(21 + n);
  const d = crypto.createDecipheriv('aes-128-gcm', key, nonce); d.setAuthTag(data.subarray(-16));
  return JSON.parse(Buffer.concat([d.update(data.subarray(0, -16)), d.final()]).toString().replace(/\x02\0*$/, ''));
};

let due: unknown[] = [], account: unknown[] = [], calls: { url: string; method: string; headers: Headers; body: Buffer }[] = [], mailUp = true;
globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
  const req = new Request(input, init), url = req.url; calls.push({ url, method: req.method, headers: req.headers, body: Buffer.from(await req.arrayBuffer()) });
  if (url.includes('/rpc/function_settings')) return Response.json({ REMINDER_SECRET: 'let-me-in', EMAIL_FROM: 'Hop <hop@example.com>', SITE_URL: 'https://wrong.example' });
  if (url.includes('/rpc/claim_due')) { const d = due; due = []; return Response.json(d); }
  if (url.includes('/rpc/account_emails_due')) return Response.json(account);
  if (url.includes('gone')) return new Response(null, { status: 410 });
  if (url.startsWith('https://api.resend.com')) return new Response('{}', { status: mailUp ? 200 : 500 });
  return new Response(null, { status: url.startsWith('https://fcm') ? 201 : 204 });
}) as typeof fetch;
const send = async (list: unknown[], secret = 'let-me-in') => { due = list; calls = []; const r = await handler(new Request('https://x.test', { method: 'POST', headers: { 'x-reminder-secret': secret } })); return { status: r.status, body: r.status === 200 ? await r.json() : null }; };
const nudge = { id: 'n1', type: 'routine_nudge', title: 'Maths time for Sam', body: 'Felix spotted a bonus XP round!', email: 'p@example.com', devices: null as unknown, digest: null as unknown };
const to = (part: string) => calls.filter((c) => c.url.includes(part));

Deno.env.delete('REMINDER_SECRET');
const ask = (secret: string) => handler(new Request('https://x.test', { method: 'POST', headers: { 'x-reminder-secret': secret } })).then((x) => x.status);
check((await Promise.all([ask('wrong'), ask('let-me-in')])).join() === '401,200', 'two calls at once on a fresh start both wait for the settings'); calls = [];
check((await send([nudge], 'wrong')).status === 401 && calls.length === 0, 'a wrong secret does nothing, and the settings are not read again');
let r = await send([{ ...nudge, devices: [device('https://fcm.googleapis.com/fcm/send/abc')] }]);
check(r.body.web_push === 1 && to('resend').length === 0, 'push goes first, with no email as well');
const p = to('fcm')[0]; check(open(p.body).title === nudge.title && open(p.body).id === 'n1', 'a browser can open the encrypted message');
check(/^vapid t=.+, k=/.test(p.headers.get('authorization') ?? ''), 'the push is signed');
r = await send([{ ...nudge, devices: [device('https://fcm.googleapis.com/gone')] }]);
check(r.body.email === 1 && to('push_subscriptions').some((c) => c.method === 'DELETE'), 'a cancelled browser is forgotten and email is used');
r = await send([{ ...nudge, devices: [device('https://169.254.169.254/latest'), device('https://fcm.googleapis.com.evil.test/x')] }]);
check(!calls.some((c) => /169\.254|evil/.test(c.url) && !c.url.includes('push_subscriptions')), 'addresses that are not push services are never called');
r = await send([nudge]); check(JSON.parse(to('resend')[0].body.toString()).from === 'Hop <hop@example.com>', 'a setting that is only in the Vault is used');
mailUp = false; r = await send([nudge]); check(r.body.in_app === 1 && to('notification_logs').some((c) => c.body.toString().includes('in_app')), 'if email fails, the notice stays in the app');
mailUp = true; await send([{ ...nudge, type: 'weekly_parent_digest', title: 'This week in maths', digest: [{ name: '<b>Sam', year: 4, rounds: 3, accuracy: 80, xp: 240, rank: 2, streak: 5 }, { name: 'Lily', year: 7, rounds: 0, accuracy: null, xp: 0, rank: null, streak: 0 }] }]);
const m = JSON.parse(to('resend')[0].body.toString()); check(m.text.includes('3 rounds finished') && m.text.includes('80% right') && m.text.includes('Number 2 in Year 4') && m.text.includes('Lily, Year 7\nNo rounds') && !m.html.includes('<b>Sam'), 'the weekly email has rounds, accuracy, streak and place');
account = [{ id: 'p1', kind: 'consent', email: 'p@example.com', closes_on: null }, { id: 'p2', kind: 'closing', email: 'q@example.com', closes_on: '2028-03-04' }];
r = await send([]); const mails = to('resend').map((c) => JSON.parse(c.body.toString()));
check(r.body.account === 2 && /nickname, a made-up name for the leaderboard, school year/.test(mails[0].text) && /ends your consent/.test(mails[0].text) && mails[0].text.includes('vitalcaredx@gmail.com') && mails[0].text.includes('https://maths.example/#/privacy') && /when you agreed.*last used.*address for that browser/.test(mails[0].text), 'the consent email says what is stored and how to withdraw');
check(mails[1].text.includes('on or after 4 March 2028') && to('account_email_sent').length === 2, 'the warning email names the date, and sent emails are marked');
mailUp = false; r = await send([]); check(r.body.account === 0 && to('account_email_sent').length === 0, 'a failed account email is not marked, so it is tried again');
Deno.exit(0);
