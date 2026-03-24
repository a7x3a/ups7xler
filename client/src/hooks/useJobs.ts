import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { useJobStore, type Job } from '../store/jobStore.ts';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1/upscale';

export const useJobs = () => {
  return useQuery<Job[]>({
    queryKey: ['jobs'],
    queryFn: async () => {
      const { data } = await axios.get(`${API_BASE}/jobs`);
      return data;
    },
    refetchInterval: 2000,
  });
};

interface UploadParams {
  files: File[];
  model: string;
  scale: string;
}

export const useUploadFiles = () => {
  const queryClient = useQueryClient();
  const { addJobs, updateJob, removeJob } = useJobStore();

  return useMutation({
    mutationFn: async ({ files, model, scale }: UploadParams) => {
      const promises = files.map(async (file) => {
        const uploadId = `upload-${Date.now()}-${Math.random().toString(36).substring(7)}`;
        const type = file.type.startsWith('video') ? 'video' : 'image';
        
        // Optimistic UI for upload
        addJobs([{
          id: uploadId,
          originalName: file.name,
          filename: file.name,
          status: 'uploading',
          progress: 0,
          type
        }]);

        const formData = new FormData();
        formData.append('file', file);
        formData.append('model', model);
        formData.append('scale', scale);

        try {
          const { data } = await axios.post(`${API_BASE}/${type}`, formData, {
            onUploadProgress: (progressEvent) => {
              const percentCompleted = Math.round((progressEvent.loaded * 100) / (progressEvent.total || 1));
              updateJob(uploadId, { progress: percentCompleted });
            }
          });
          // Remove temporary job on success since query will fetch it
          removeJob(uploadId);
          return data;
        } catch (error) {
          updateJob(uploadId, { status: 'failed' });
          throw error;
        }
      });
      return Promise.all(promises);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
    },
  });
};

export const useDeleteJob = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (jobId: string) => {
      const { data } = await axios.delete(`${API_BASE}/jobs/${jobId}`);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
    },
  });
};
