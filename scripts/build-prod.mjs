import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

function run(cmd, extraEnv = {}) {
  console.log(`\n> ${cmd}`);
  execSync(cmd, {
    stdio: 'inherit',
    env: { ...process.env, ...extraEnv },
  });
}

run('npm --workspace=@job-portal/shared run build');
run('npm --workspace=@job-portal/resume-studio run build', {
  VITE_BASE_PATH: '/remotes/resume-studio/',
});
run('npm --workspace=@job-portal/job-feed run build', {
  VITE_BASE_PATH: '/remotes/job-feed/',
});
run('npm --workspace=@job-portal/shell run build', {
  VITE_SINGLE_ORIGIN: 'true',
});
run('npm --workspace=@job-portal/api run build');

// Assemble unified static CDN output directory (public-dist/) for Vercel & single-origin hosting
const root = process.cwd();
const outDir = path.join(root, 'public-dist');
fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(path.join(outDir, 'remotes'), { recursive: true });

fs.cpSync(path.join(root, 'apps', 'shell', 'dist'), outDir, { recursive: true });
fs.cpSync(
  path.join(root, 'apps', 'resume-studio', 'dist'),
  path.join(outDir, 'remotes', 'resume-studio'),
  { recursive: true }
);
fs.cpSync(
  path.join(root, 'apps', 'job-feed', 'dist'),
  path.join(outDir, 'remotes', 'job-feed'),
  { recursive: true }
);

console.log('\n✓ Production single-origin MFE + Vercel public-dist build complete.');
