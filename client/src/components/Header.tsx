import React from 'react';
import { useTranslation } from 'react-i18next';
import { Layers } from 'lucide-react';

export const Header: React.FC = () => {
  const { t } = useTranslation();

  return (
    <header className="flex items-center justify-between">
      <div className="flex items-center space-x-3">
        <div className="p-2 bg-foreground text-background rounded-lg">
          <Layers className="w-5 h-5 -rotate-12" />
        </div>
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            {t('app_title') || 'AI UPSCALER'}
          </h1>
          <div className="flex items-center space-x-2 mt-0.5">
            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse object-center" />
            <p className="text-[10px] text-muted uppercase font-medium">
              Ready • CUDA Engine
            </p>
          </div>
        </div>
      </div>
    </header>
  );
};
