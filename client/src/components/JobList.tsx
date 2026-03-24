import React from 'react';
import { useTranslation } from 'react-i18next';
import { useJobs } from '../hooks/useJobs.ts';
import { useJobStore } from '../store/jobStore.ts';
import { JobCard } from './JobCard.tsx';

export const JobList: React.FC = () => {
  const { t } = useTranslation();
  const { data: fetchJobs = [] } = useJobs();
  
  const jobs = useJobStore(state => state.jobs);
  const localJobs = jobs.filter(j => j.status === 'uploading' || (j.status === 'failed' && j.id.startsWith('upload-')));

  // Merge so uploading jobs show at the top
  const allJobs = [...localJobs, ...fetchJobs.slice().reverse()];

  if (allJobs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-6 border border-border border-dashed rounded-lg bg-secondary/10 text-muted text-sm">
        {t('no_jobs') || 'No files uploaded yet'}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {allJobs.map((job) => (
        <JobCard key={job.id} job={job} />
      ))}
    </div>
  );
};
