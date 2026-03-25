import { useTranslation } from 'react-i18next';
import { Layers } from 'lucide-react';
import { SystemStats } from './SystemStats.tsx';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL;

export const Header: React.FC = () => {
  const { t } = useTranslation();
  
  const { data: stats } = useQuery({
    queryKey: ['system-stats'],
    queryFn: async () => {
      const { data } = await axios.get(`${API_BASE}/stats`);
      return data;
    },
    refetchInterval: 3000,
  });

  const isCuda = stats?.cuda_available;

  return (
    <header className="flex items-center justify-between">
      <div className="flex items-center space-x-3">
        <div className="p-2 bg-foreground text-background rounded-lg">
          <Layers className="w-5 h-5 -rotate-12" />
        </div>
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            {t('app_title') || 'UPS7XLER - Upscaler'}
          </h1>
          <div className="flex items-center space-x-2 mt-0.5">
            <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${isCuda ? 'bg-emerald-500' : 'bg-red-500'}`} />
            <p className="text-[10px] text-muted uppercase font-medium">
              Ready • {isCuda ? 'CUDA Engine' : 'CPU Mode'}
            </p>
          </div>
        </div>
      </div>
      <SystemStats />
    </header>
  );
};
