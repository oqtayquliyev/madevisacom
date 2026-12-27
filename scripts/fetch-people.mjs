// Downloads portrait photos into public/people/<first-last>.jpg for the people on the landing page.
// Run once on your own machine:  node scripts/fetch-people.mjs
// Source: randomuser.me portraits. Check their terms are fine for your production use, or swap in
// your own licensed photos using the same file names. Missing files fall back to the drawn portraits.
import fs from 'node:fs';
import path from 'node:path';

const PEOPLE = {
  'mira-okafor': ['women', 44], 'theo-lind': ['men', 32], 'carmen-ruiz': ['women', 68], 'dev-malhotra': ['men', 75], 'josh-whitaker': ['men', 52],
  'daniel-brooks': ['men', 11], 'leila-haddad': ['women', 26], 'tomas-rivera': ['men', 45], 'hannah-weiss': ['women', 12], 'kofi-mensah': ['men', 86],
  'anika-sharma': ['women', 65], 'viktor-novak': ['men', 22], 'sofia-alvarez': ['women', 33], 'ravi-patel': ['men', 64], 'grace-okoye': ['women', 90],
  'nora-lindqvist': ['women', 55], 'ben-carter': ['men', 18], 'amara-diallo': ['women', 79], 'jun-park': ['men', 41], 'maya-fischer': ['women', 21],
  'lucas-meyer': ['men', 14], 'zoe-andersson': ['women', 17], 'omar-haddad': ['men', 37], 'lena-fischer': ['women', 36], 'tariq-aziz': ['men', 58],
  'elif-demir': ['women', 59], 'noah-kim': ['men', 71], 'ines-costa': ['women', 82], 'pavel-ivanov': ['men', 25], 'hana-sato': ['women', 3],
  'priya-nair': ['women', 74], 'marcus-lee': ['men', 3], 'elena-petrova': ['women', 15], 'jonas-berg': ['men', 7], 'nigar-hasanova': ['women', 85],
  'ibrahim-yusuf': ['men', 91], 'chloe-martin': ['women', 8], 'diego-torres': ['men', 29], 'aisha-rahman': ['women', 48], 'henrik-olsen': ['men', 60],
};
const dir = path.join(process.cwd(), 'public', 'people');
fs.mkdirSync(dir, { recursive: true });
for (const [slug, [g, n]] of Object.entries(PEOPLE)) {
  const res = await fetch(`https://randomuser.me/api/portraits/${g}/${n}.jpg`);
  if (!res.ok) { console.warn('skip', slug, res.status); continue; }
  fs.writeFileSync(path.join(dir, `${slug}.jpg`), Buffer.from(await res.arrayBuffer()));
  console.log('saved', slug);
}
