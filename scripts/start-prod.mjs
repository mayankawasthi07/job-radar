import { spawn } from 'node:child_process';

const child = spawn(process.execPath, ['api/dist/index.js'], {
  stdio: 'inherit',
  env: {
    ...process.env,
    NODE_ENV: process.env.NODE_ENV || 'production',
    SERVE_STATIC: 'true',
  },
});

child.on('exit', (code) => {
  process.exit(code ?? 0);
});
