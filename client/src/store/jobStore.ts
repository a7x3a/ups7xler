import { create } from 'zustand';

export type JobStatus = 'uploading' | 'queued' | 'processing' | 'completed' | 'failed';

export interface Job {
  id: string;
  originalName: string;
  filename: string;
  status: JobStatus;
  progress: number;
  type: 'image' | 'video';
  outputUrl?: string;
  originalUrl?: string;
  thumbnailUrl?: string;
}

interface JobState {
  jobs: Job[];
  selectedJobId: string | null;
  addJobs: (newJobs: Job[]) => void;
  updateJob: (id: string, updates: Partial<Job>) => void;
  removeJob: (id: string) => void;
  setSelectedJobId: (id: string | null) => void;
  clearJobs: () => void;
}

export const useJobStore = create<JobState>((set) => ({
  jobs: [],
  selectedJobId: null,
  addJobs: (newJobs) => set((state) => ({ jobs: [...newJobs, ...state.jobs] })),
  updateJob: (id, updates) =>
    set((state) => ({
      jobs: state.jobs.map((job) =>
        job.id === id ? { ...job, ...updates } : job
      ),
    })),
  removeJob: (id) =>
    set((state) => ({
      jobs: state.jobs.filter((job) => job.id !== id),
    })),
  setSelectedJobId: (id) => set({ selectedJobId: id }),
  clearJobs: () => set({ jobs: [] }),
}));
