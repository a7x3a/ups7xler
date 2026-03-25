import React, { useState, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Upload, Sliders, Film, Image as ImageIcon, Sparkles } from 'lucide-react';
import { useUploadFiles } from '../hooks/useJobs.ts';

export const UploadSection: React.FC = () => {
  const { t } = useTranslation();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const { mutate: uploadFiles, isPending } = useUploadFiles();

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const [resolution, setResolution] = useState('2x');
  const [model, setModel] = useState('real_sr');
  const [filter, setFilter] = useState('none');
  const [fps, setFps] = useState<number>(60);
  const [codec, setCodec] = useState('h265');
  const [quality, setQuality] = useState('high');
  const [mode, setMode] = useState('default');

  const processUpload = (files: File[]) => {
    if (files.length === 0) return;
    uploadFiles({ 
      files, 
      model, 
      resolution, 
      filter, 
      fps, 
      codec, 
      quality, 
      mode 
    });
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    processUpload(Array.from(e.dataTransfer.files));
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      processUpload(Array.from(e.target.files));
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-8">
      {/* Configuration Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Model Selection */}
        <div className="space-y-3 p-4 rounded-xl bg-secondary/5 border border-border/50">
          <div className="flex items-center gap-2 mb-1">
            <Sparkles className="w-4 h-4 text-muted" />
            <label className="text-xs font-bold text-muted uppercase tracking-widest">
              {t('model_type')}
            </label>
          </div>
          <select 
            value={model}
            onChange={(e) => setModel(e.target.value)}
            className="w-full bg-background/50 border border-border rounded-lg px-3 py-2 text-sm text-foreground outline-none focus:ring-1 focus:ring-foreground transition-all"
          >
            <option value="real_sr">SWINIR REAL (Default)</option>
            <option value="color_dn_15">COLOR DENOISE (Low)</option>
            <option value="color_dn_25">COLOR DENOISE (Med)</option>
            <option value="color_dn_50">COLOR DENOISE (High)</option>
            <option value="gray_dn_15">GRAY DENOISE (Low)</option>
            <option value="gray_dn_25">GRAY DENOISE (Med)</option>
            <option value="gray_dn_50">GRAY DENOISE (High)</option>
            <option value="jpeg_car_10">JPEG REMOVAL (v1)</option>
            <option value="jpeg_car_20">JPEG REMOVAL (v2)</option>
            <option value="jpeg_car_30">JPEG REMOVAL (v3)</option>
            <option value="jpeg_car_40">JPEG REMOVAL (v4)</option>
          </select>
        </div>

        {/* Resolution & Scaling */}
        <div className="space-y-3 p-4 rounded-xl bg-secondary/5 border border-border/50">
          <div className="flex items-center gap-2 mb-1">
            <Sliders className="w-4 h-4 text-muted" />
            <label className="text-xs font-bold text-muted uppercase tracking-widest">
              {t('resolution')}
            </label>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {[
              { val: 'original', label: '1X' },
              { val: '2x', label: '2X' },
              { val: '4k', label: '4K' },
              { val: '8k', label: '8K' }
            ].map((r) => (
              <button
                key={r.val}
                onClick={() => setResolution(r.val)}
                className={`py-2 rounded-lg font-medium text-[10px] transition-all border ${
                  resolution === r.val 
                    ? 'bg-foreground text-background border-foreground shadow-lg' 
                    : 'bg-background/20 text-foreground border-border hover:border-muted'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        {/* Filters */}
        <div className="space-y-3 p-4 rounded-xl bg-secondary/5 border border-border/50">
          <div className="flex items-center gap-2 mb-1">
            <ImageIcon className="w-4 h-4 text-muted" />
            <label className="text-xs font-bold text-muted uppercase tracking-widest">
              {t('filters')}
            </label>
          </div>
          <select 
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="w-full bg-background/50 border border-border rounded-lg px-3 py-2 text-sm text-foreground outline-none focus:ring-1 focus:ring-foreground transition-all"
          >
            <option value="none">{t('filter_none')}</option>
            <option value="cinematic">{t('filter_cinematic')}</option>
            <option value="vibrant">{t('filter_vibrant')}</option>
            <option value="tiktok">{t('filter_tiktok')}</option>
            <option value="dark">{t('filter_dark')}</option>
          </select>
        </div>

        {/* Video Advanced (Only if needed, but shown for consistency) */}
        <div className="col-span-1 md:col-span-2 lg:col-span-3 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 p-4 rounded-xl bg-secondary/5 border border-border/50">
          <div className="lg:col-span-4 flex items-center gap-2 mb-1 border-b border-border/50 pb-2">
            <Film className="w-4 h-4 text-muted" />
            <label className="text-xs font-bold text-muted uppercase tracking-widest">
              {t('video_settings')}
            </label>
          </div>
          
          {/* FPS */}
          <div className="space-y-2">
            <label className="text-[10px] text-muted uppercase">{t('fps_interpolation')}</label>
            <div className="flex gap-1.5">
              {[30, 60, 120].map((f) => (
                <button
                  key={f}
                  onClick={() => setFps(f)}
                  className={`flex-1 py-1.5 rounded-lg text-[10px] border transition-all ${
                    fps === f ? 'bg-foreground text-background border-foreground' : 'bg-background/20 border-border hover:border-muted'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {/* Codec */}
          <div className="space-y-2">
            <label className="text-[10px] text-muted uppercase">{t('codec')}</label>
            <select value={codec} onChange={(e) => setCodec(e.target.value)} className="w-full bg-background/50 border border-border rounded-lg px-2 py-1.5 text-[10px] outline-none">
              <option value="h264">H.264</option>
              <option value="h265">H.265 (HEVC)</option>
            </select>
          </div>

          {/* Quality */}
          <div className="space-y-2">
            <label className="text-[10px] text-muted uppercase">{t('quality')}</label>
            <div className="flex gap-1.5">
              {['high', 'medium', 'low'].map((q) => (
                <button
                  key={q}
                  onClick={() => setQuality(q)}
                  className={`flex-1 py-1.5 rounded-lg text-[10px] border capitalize transition-all ${
                    quality === q ? 'bg-foreground text-background border-foreground' : 'bg-background/20 border-border hover:border-muted'
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* TikTok Mode */}
          <div className="space-y-2">
            <label className="text-[10px] text-muted uppercase">{t('tiktok_mode')}</label>
            <button
              onClick={() => setMode(mode === 'tiktok' ? 'default' : 'tiktok')}
              className={`w-full py-1.5 rounded-lg text-[10px] border transition-all flex items-center justify-center gap-2 ${
                mode === 'tiktok' ? 'bg-pink-600/20 text-pink-500 border-pink-500/50 shadow-[0_0_15px_rgba(219,39,119,0.2)]' : 'bg-background/20 border-border hover:border-muted'
              }`}
            >
              {mode === 'tiktok' ? 'ENABLED' : 'DISABLED'}
            </button>
          </div>
        </div>
      </div>

      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => !isPending && fileInputRef.current?.click()}
        className={`w-full h-48 sm:h-64 border-2 border-dashed rounded-xl transition-colors flex flex-col items-center justify-center cursor-pointer ${
          isDragging ? 'border-foreground bg-secondary/20' : 'border-border hover:border-muted hover:bg-secondary/10'
        } ${isPending ? 'opacity-50 cursor-not-allowed pointer-events-none' : ''}`}
      >
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileSelect}
          multiple
          className="hidden"
          accept="image/*,video/*,.heic,.heif"
        />
        
        <div className="p-8 rounded-full bg-secondary/10 group-hover:bg-secondary/20 transition-all mb-4 group-hover:scale-110">
          <Upload className={`w-8 h-8 ${isDragging ? 'text-foreground' : 'text-muted'}`} />
        </div>
        <h3 className="text-base font-semibold text-foreground mb-1">
          {t('upload_cta')}
        </h3>
        <p className="text-sm text-muted">
          {t('select_files')}
        </p>
        <div className="mt-4 flex gap-3">
          <span className="px-2 py-0.5 rounded bg-border/50 text-[10px] text-muted">PNG/JPG</span>
          <span className="px-2 py-0.5 rounded bg-pink-500/10 text-pink-500/80 text-[10px] font-bold">HEIC</span>
          <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-500/80 text-[10px] font-bold">MP4/MOV</span>
        </div>
      </div>
    </div>
  );
};
