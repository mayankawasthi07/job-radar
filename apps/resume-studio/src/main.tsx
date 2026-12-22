import React, { useState } from 'react';
import ReactDOM from 'react-dom/client';
import type { ParsedResume } from '@job-portal/shared';
import ResumeStudioWidget from './ResumeStudioWidget';
import './index.css';

function StandaloneApp() {
  const [resume, setResume] = useState<ParsedResume | null>(null);
  return (
    <div className="max-w-3xl mx-auto p-6">
      <ResumeStudioWidget
        resume={resume}
        onResumeReady={setResume}
        onClearResume={() => setResume(null)}
        apiBaseUrl="http://localhost:4003"
      />
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <StandaloneApp />
  </React.StrictMode>
);
