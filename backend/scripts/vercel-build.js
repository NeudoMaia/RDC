const { execSync } = require('child_process');

function run(cmd) {
  console.log(`[vercel-build] Running: ${cmd}`);
  execSync(cmd, { stdio: 'inherit' });
}

run('npx prisma generate');

if (process.env.VERCEL && process.env.DATABASE_URL) {
  run('npx prisma db push --skip-generate');
} else {
  console.log('[vercel-build] Skipping prisma db push (VERCEL or DATABASE_URL not set).');
}

run('npx tsc');
