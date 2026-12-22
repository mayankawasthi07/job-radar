import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';
import type { TargetCompany } from '@job-portal/shared';
import JobFeedBoard from './JobFeedBoard';
import './index.css';

function StandaloneFeed() {
  const [companies, setCompanies] = useState<TargetCompany[]>([]);

  useEffect(() => {
    fetch('http://localhost:4003/api/companies')
      .then((r) => (r.ok ? r.json() : { companies: [] }))
      .then((d) => setCompanies(d.companies || []))
      .catch(() => {});
  }, []);

  return (
    <div className="max-w-6xl mx-auto p-6">
      <JobFeedBoard
        companies={companies}
        apiBaseUrl="http://localhost:4003"
        onToggleCompany={(id) =>
          setCompanies((prev) => prev.map((c) => (c.id === id ? { ...c, enabled: !c.enabled } : c)))
        }
        onAddCompanies={(list) => setCompanies((prev) => [...list, ...prev])}
      />
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <StandaloneFeed />
  </React.StrictMode>
);
