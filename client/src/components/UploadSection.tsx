import React, { useState, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Upload } from 'lucide-react';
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

  const [scale, setScale] = useState('4');
  const [model, setModel] = useState('real_sr');

  const processUpload = (files: File[]) => {
    if (files.length === 0) return;
    uploadFiles({ files, model, scale });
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
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1">
          <label className="text-xs font-semibold text-muted mb-2 block uppercase tracking-wider">
            {t('upscale_factor')}
          </label>
          <div className="flex gap-2">
            {['2', '4', '8'].map((f) => (
              <button
                key={f}
                onClick={() => setScale(f)}
                className={`flex-1 py-2 rounded-md font-medium text-sm transition-colors border ${
                  scale === f 
                    ? 'bg-foreground text-background border-foreground' 
                    : 'bg-transparent text-foreground border-border hover:border-muted'
                }`}
              >
                {f}X
              </button>
            ))}
          </div>
        </div>
        
        <div className="flex-1">
          <label className="text-xs font-semibold text-muted mb-2 block uppercase tracking-wider">
            {t('model_type')}
          </label>
          <select 
            value={model}
            onChange={(e) => setModel(e.target.value)}
            className="w-full bg-transparent border border-border rounded-md px-3 py-2 text-sm text-foreground outline-none focus:border-foreground transition-colors"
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
          accept="image/*,video/*"
        />
        
        <Upload className={`w-8 h-8 mb-4 ${isDragging ? 'text-foreground' : 'text-muted'}`} />
        <h3 className="text-base font-semibold text-foreground mb-1">
          {t('upload_cta') || 'Drop files here or click'}
        </h3>
        <p className="text-sm text-muted">
          {t('select_files') || 'Supports PNG, JPG, WEBP, MP4'}
        </p>
      </div>
    </div>
  );
};
