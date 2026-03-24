import React from 'react';
import { FileImage, FileVideo, Download, Eye, AlertCircle, Loader2 } from 'lucide-react';
import { useJobStore, type Job } from '../store/jobStore.ts';

interface JobCardProps {
  job: Job;
}

export const JobCard: React.FC<JobCardProps> = ({ job }) => {
  const setSelectedJobId = useJobStore((state) => state.setSelectedJobId);

  const isUploading = job.status === 'uploading';
  const isProcessing = job.status === 'processing';
  const isCompleted = job.status === 'completed';
  const isFailed = job.status === 'failed';
  const isQueued = job.status === 'queued';

  let statusText = job.status.toUpperCase();
  if (isUploading) statusText = 'UPLOADING';
  if (isQueued) statusText = 'QUEUED';
  if (isProcessing) statusText = 'UPSCALING';
  if (isCompleted) statusText = 'DONE';
  if (isFailed) statusText = 'FAILED';

  return (
    <div className="p-4 border border-border bg-background rounded-lg hover:border-muted transition-colors">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center space-x-3 overflow-hidden">
          <div className="flex shrink-0">
            {job.type === 'video' ? (
              <FileVideo className="w-5 h-5 text-muted" />
            ) : (
              <FileImage className="w-5 h-5 text-muted" />
            )}
          </div>
          <p className="text-sm font-medium text-foreground truncate max-w-[150px]" title={job.originalName}>
            {job.originalName}
          </p>
        </div>
        
        <div className="flex shrink-0 items-center space-x-2">
          {isFailed && <AlertCircle className="w-4 h-4 text-red-500" />}
          {(isUploading || isProcessing || isQueued) && <Loader2 className="w-4 h-4 text-muted animate-spin" />}
          <span className="text-xs font-semibold text-muted">
            {statusText} {(isUploading || isProcessing) && `${job.progress}%`}
          </span>
        </div>
      </div>

      {(isUploading || isProcessing) && (
        <div className="w-full h-1 bg-secondary rounded-full overflow-hidden">
          <div
            className="h-full bg-foreground transition-all duration-300"
            style={{ width: `${job.progress || 0}%` }}
          />
        </div>
      )}

      {isCompleted && (
        <div className="flex space-x-2 mt-3 pt-3 border-t border-border">
          <button 
            onClick={() => setSelectedJobId(job.id)}
            className="flex-1 flex items-center justify-center space-x-1.5 py-1.5 bg-secondary hover:bg-border text-foreground text-xs font-medium rounded-md transition-colors"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Preview</span>
          </button>
          <a
            href={job.outputUrl}
            download
            className="flex items-center justify-center px-4 py-1.5 bg-foreground text-background hover:opacity-90 rounded-md transition-opacity"
          >
            <Download className="w-3.5 h-3.5" />
          </a>
        </div>
      )}
    </div>
  );
};
