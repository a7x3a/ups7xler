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
      resolution: 'Output Resolution',
      filters: 'Post-Processing Filter',
      video_settings: 'Video Encoding Settings',
      fps_interpolation: 'Motion Interpolation',
      codec: 'Video Codec',
      quality: 'Output Quality',
      tiktok_mode: 'TikTok Social Media Mode',
      tiktok_mode_desc: 'Optimized for vertical mobile viewing',
      original: 'Original',
      res_2x: '2X Upscale',
      res_4k: '4K Resolution',
      res_8k: '8K Resolution',
      fps_30: '30 FPS',
      fps_60: '60 FPS (Smooth)',
      fps_120: '120 FPS (Ultra Smooth)',
      filter_none: 'None',
      filter_cinematic: 'Cinematic',
      filter_vibrant: 'Vibrant Colors',
      filter_tiktok: 'TikTok Style',
      filter_dark: 'Dark & Moody',
      codec_h264: 'H.264 (Compatibility)',
      codec_h265: 'H.265 (High Efficiency)',
      quality_high: 'High (CRF 18)',
      quality_medium: 'Medium (CRF 23)',
      quality_low: 'Low (CRF 28)',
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
