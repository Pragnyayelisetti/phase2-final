import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

const loadJson = (lang) =>
  JSON.parse(fs.readFileSync(path.join(root, 'src', 'locales', lang, 'translation.json'), 'utf8'));

const flattenKeys = (obj, prefix = '') => {
  const keys = [];
  for (const [k, v] of Object.entries(obj)) {
    const full = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...flattenKeys(v, full));
    } else {
      keys.push(full);
    }
  }
  return keys.sort();
};

const en = loadJson('en');
const te = loadJson('te');
const hi = loadJson('hi');

const enKeys = flattenKeys(en);
const teKeys = flattenKeys(te);
const hiKeys = flattenKeys(hi);

const missingTe = enKeys.filter((k) => !teKeys.includes(k));
const missingHi = enKeys.filter((k) => !hiKeys.includes(k));

const checks = {
  en_key_count_positive: enKeys.length > 80,
  te_matches_en_keys: missingTe.length === 0,
  hi_matches_en_keys: missingHi.length === 0,
  te_contains_telugu_script: /[\u0C00-\u0C7F]/.test(JSON.stringify(te)),
  hi_contains_devanagari_script: /[\u0900-\u097F]/.test(JSON.stringify(hi)),
  en_chat_samples_present: Array.isArray(en.chat?.samples) && en.chat.samples.length === 6,
  tour_has_6_steps: Object.keys(en.tour?.steps || {}).length === 6,
};

for (const [name, ok] of Object.entries(checks)) {
  console.log(`[${ok ? 'PASS' : 'FAIL'}] ${name}`);
}
console.log(`Translation keys: en=${enKeys.length}, te=${teKeys.length}, hi=${hiKeys.length}`);

if (missingTe.length) console.log('Missing in te:', missingTe);
if (missingHi.length) console.log('Missing in hi:', missingHi);

if (!Object.values(checks).every(Boolean)) {
  process.exit(1);
}
