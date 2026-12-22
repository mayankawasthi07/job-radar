import { execSync } from 'node:child_process';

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
console.log('\n✓ Production single-origin MFE build complete.');
