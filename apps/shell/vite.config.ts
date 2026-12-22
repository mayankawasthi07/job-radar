import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import federation from '@originjs/vite-plugin-federation';

const singleOrigin = process.env.VITE_SINGLE_ORIGIN === 'true';
const resumeStudioUrl =
  process.env.VITE_RESUME_STUDIO_URL ||
  (singleOrigin
    ? '/remotes/resume-studio/assets/remoteEntry.js'
    : 'http://localhost:4001/assets/remoteEntry.js');
const jobFeedUrl =
  process.env.VITE_JOB_FEED_URL ||
  (singleOrigin
    ? '/remotes/job-feed/assets/remoteEntry.js'
    : 'http://localhost:4002/assets/remoteEntry.js');

export default defineConfig({
  plugins: [
    react(),
    federation({
      name: 'shell',
      remotes: {
        resumeStudio: resumeStudioUrl,
        jobFeed: jobFeedUrl,
      },
      shared: ['react', 'react-dom'],
    }),
  ],
  server: {
    port: 4000,
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://localhost:4003',
        changeOrigin: true,
      },
    },
  },
  preview: {
    port: 4000,
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://localhost:4003',
        changeOrigin: true,
      },
    },
  },
  build: {
    modulePreload: false,
    target: 'esnext',
    minify: false,
    cssCodeSplit: false,
  },
});
