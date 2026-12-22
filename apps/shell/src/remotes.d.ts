declare module 'resumeStudio/ResumeStudioWidget' {
  import type { ComponentType } from 'react';
  import type { JobOpening, ParsedResume } from '@job-portal/shared';

  export interface ResumeStudioWidgetProps {
    resume?: ParsedResume | null;
    onResumeReady?: (resume: ParsedResume) => void;
    onClearResume?: () => void;
    onAnalyzeCustomJd?: (job: JobOpening) => void;
    apiBaseUrl?: string;
  }

  const ResumeStudioWidget: ComponentType<ResumeStudioWidgetProps>;
  export default ResumeStudioWidget;
}

declare module 'resumeStudio/AtsTweakDrawer' {
  import type { ComponentType } from 'react';
  import type { AiAuthStatus, JobOpening, ParsedResume } from '@job-portal/shared';

  export interface AtsTweakDrawerProps {
    job: JobOpening | null;
    resume?: ParsedResume | null;
    aiStatus?: AiAuthStatus;
    apiBaseUrl?: string;
    onClose: () => void;
    onOpenAiSettings?: () => void;
    onAiUsed?: () => void;
  }

  const AtsTweakDrawer: ComponentType<AtsTweakDrawerProps>;
  export default AtsTweakDrawer;
}

declare module 'jobFeed/JobFeedBoard' {
  import type { ComponentType } from 'react';
  import type { JobOpening, TargetCompany } from '@job-portal/shared';

  export interface JobFeedBoardProps {
    companies: TargetCompany[];
    resume?: ParsedResume | null;
    apiBaseUrl?: string;
    onInspectTweaks?: (job: JobOpening) => void;
    onToggleCompany?: (companyId: string) => void;
    onAddCompany?: (company: TargetCompany) => void;
    onAddCompanies?: (companies: TargetCompany[]) => void;
  }

  const JobFeedBoard: ComponentType<JobFeedBoardProps>;
  export default JobFeedBoard;
}
