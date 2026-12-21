// Builds config.js from config.example.js using the SUPABASE_URL and SUPABASE_ANON_KEY environment
// variables (GitHub repository secrets). Used by .github/workflows/pages.yml. Refuses anything that
// looks like a secret (service_role) key, so that key can never be published by mistake.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const url = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
const key = (process.env.SUPABASE_ANON_KEY || '').trim();
function stop(msg) { console.error('::error::' + msg); process.exit(1); }
if (!url || !key) stop('Add the repository secrets SUPABASE_URL and SUPABASE_ANON_KEY (Settings > Secrets and variables > Actions).');
if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)) stop('SUPABASE_URL should look like https://abcd1234.supabase.co');
if (/^sb_secret_/.test(key) || /service_role/.test(key)) stop('SUPABASE_ANON_KEY is a secret key. Use the publishable (anon) key instead.');
if (key.split('.').length === 3) {
  try { const p = JSON.parse(Buffer.from(key.split('.')[1], 'base64').toString()); if (p.role !== 'anon') stop('SUPABASE_ANON_KEY is not the anon key.'); }
  catch (e) { stop('SUPABASE_ANON_KEY could not be read.'); }
} else if (!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)) stop('SUPABASE_ANON_KEY should start with sb_publishable_');
const tpl = fs.readFileSync(path.join(root, 'config.example.js'), 'utf8');
if (!tpl.includes('__SUPABASE_URL__') || !tpl.includes('__SUPABASE_ANON_KEY__')) stop('config.example.js is missing its placeholders.');
fs.writeFileSync(path.join(root, 'config.js'), tpl.replace('__SUPABASE_URL__', url).replace('__SUPABASE_ANON_KEY__', key));
console.log('config.js written for ' + url);
