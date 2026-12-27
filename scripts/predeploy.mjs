// Runs before the Cloudflare build (`npm run cf:build`): applies pending database migrations
// so the deployed code and the schema cannot drift apart.
//   SKIP_MIGRATE=1   skip (for example on preview deploys that must not touch the database)
//   no DATABASE_URL  skip (local SQLite migrates itself)
import { spawnSync } from 'node:child_process';

if (process.env.SKIP_MIGRATE === '1' || process.env.SKIP_MIGRATE === 'true') {
  console.log('predeploy: SKIP_MIGRATE is set, not running migrations.');
} else if (!process.env.DATABASE_URL) {
  console.log('predeploy: no DATABASE_URL, nothing to migrate.');
} else {
  const r = spawnSync(process.execPath, ['--experimental-strip-types', '--disable-warning=ExperimentalWarning', 'scripts/migrate.ts'], { stdio: 'inherit', env: process.env });
  if (r.status !== 0) {
    console.error('predeploy: migrations failed, so the build is stopped instead of shipping code the database cannot run.');
    process.exit(r.status ?? 1);
  }
  // Seed the Human Advantage data now, so the first visitor does not wait for it.
  const seed = spawnSync(process.execPath, ['--experimental-strip-types', '--disable-warning=ExperimentalWarning', 'scripts/seed-human.ts'], { stdio: 'inherit', env: process.env });
  if (seed.status !== 0) {
    console.error('predeploy: seeding the Human Advantage data failed, so the build is stopped.');
    process.exit(seed.status ?? 1);
  }
}
