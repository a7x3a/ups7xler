import React from 'react';
import { useTranslation } from 'react-i18next';
import { useJobs, useDeleteJob } from '../hooks/useJobs.ts';
import { useJobStore } from '../store/jobStore.ts';
import { JobCard } from './JobCard.tsx';

export const JobList: React.FC = () => {
  const { t } = useTranslation();
  const { data: fetchJobs = [] } = useJobs();
  const { mutate: deleteJob } = useDeleteJob();
  
  const jobs = useJobStore(state => state.jobs);
  const removeJob = useJobStore(state => state.removeJob);
  const localJobs = jobs.filter(j => j.status === 'uploading' || (j.status === 'failed' && j.id.startsWith('upload-')));

  // Merge so uploading jobs show at the top
  const allJobs = [...localJobs, ...fetchJobs.slice().reverse()];

  const handleDelete = (id: string) => {
    // If it's a local upload job, just remove from store
    if (id.startsWith('upload-')) {
      removeJob(id);
    } else {
      // Delete from backend
      deleteJob(id);
    }
  };

  if (allJobs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-6 border border-border border-dashed rounded-lg bg-secondary/10 text-muted text-sm">
        {t('no_jobs') || 'No files uploaded yet'}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {allJobs.map((job) => (
        <JobCard key={job.id} job={job} onDelete={handleDelete} />
      ))}
    </div>
  );
};
