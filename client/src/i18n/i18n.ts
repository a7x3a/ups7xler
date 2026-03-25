import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

const resources = {
  en: {
    translation: {
      app_title: 'UPS7XLER - Upscaler',
      upload_cta: 'Drag & drop images or videos here',
      select_files: 'Select Files',
      upscale_factor: 'Upscale Factor',
      model_type: 'Model Type',
      start_processing: 'Start Upscaling',
      status_uploading: 'Uploading',
      status_queued: 'Queued',
      status_processing: 'Processing',
      status_completed: 'Completed',
      status_failed: 'Failed',
      job_list: 'Job History',
      no_jobs: 'No active jobs',
      download: 'Download',
      preview: 'Preview Comparison',
    },
  },
};

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: 'en',
    interpolation: {
      escapeValue: false,
    },
  });

export default i18n;
