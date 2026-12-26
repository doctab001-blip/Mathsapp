// Copies the three public values from .env into config.js. It never touches the secret ones.
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
const env = Object.fromEntries(fs.readFileSync(path.join(root, '.env'), 'utf8').split('\n').map((l) => /^\s*([A-Z_]+)\s*=\s*"?([^"\s#]*)/.exec(l)).filter(Boolean).map((m) => [m[1], m[2]]));
const url = env.NEXT_PUBLIC_SUPABASE_URL || '', key = env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '', vapid = env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || '';
const role = key.split('.').length === 3 && JSON.parse(Buffer.from(key.split('.')[1], 'base64url')).role;
if (key.startsWith('sb_secret_') || role === 'service_role') throw new Error('NEXT_PUBLIC_SUPABASE_ANON_KEY holds a secret key. Use the publishable (or anon) key.');
if (!/^https?:\/\//.test(url) || !key) throw new Error('.env needs NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.');
const file = path.join(root, 'config.js');
fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace(/window\.MathsConfig = .*/, () => `window.MathsConfig = ${JSON.stringify({ supabaseUrl: url, supabaseKey: key, vapidPublicKey: vapid })};`));
console.log('config.js is ready.');
