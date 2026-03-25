import React from 'react';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import { Cpu, Zap, Database } from 'lucide-react';

const API_BASE = import.meta.env.VITE_API_BASE_URL;

interface Stats {
  cpu_usage: number;
  ram_usage: number;
  cuda_available: boolean;
  gpu_name: string;
  gpu_usage: number;
  vram_usage: number;
}

export const SystemStats: React.FC = () => {
  const { data: stats } = useQuery<Stats>({
    queryKey: ['system-stats'],
    queryFn: async () => {
      const { data } = await axios.get(`${API_BASE}/stats`);
      return data;
    },
    refetchInterval: 3000,
  });

  if (!stats) return null;

  return (
    <div className="flex items-center space-x-4 px-3 py-1.5 bg-secondary/10 rounded-full border border-border/50 backdrop-blur-sm shadow-sm group">
      <div className="flex items-center space-x-1.5" title={`CPU Usage: ${stats.cpu_usage}%`}>
        <Cpu className="w-3.5 h-3.5 text-muted group-hover:text-blue-400 transition-colors" />
        <span className="text-[10px] font-bold text-foreground/80">{stats.cpu_usage}%</span>
      </div>

      <div className="h-3 w-px bg-border" />

      <div className="flex items-center space-x-1.5" title={stats.cuda_available ? `GPU: ${stats.gpu_name}` : 'CUDA NOT AVAILABLE - USING CPU'}>
        <Zap className={`w-3.5 h-3.5 transition-all ${stats.cuda_available ? 'text-emerald-500' : 'text-red-500'}`} />
        <span className={`text-[10px] font-bold ${stats.cuda_available ? 'text-emerald-500' : 'text-red-500'}`}>
          {stats.cuda_available ? `${stats.gpu_usage}%` : 'OFFLINE'}
        </span>
      </div>

      <div className="h-3 w-px bg-border" />

      <div className="flex items-center space-x-1.5" title={`RAM Usage: ${stats.ram_usage}%`}>
        <Database className="w-3.5 h-3.5 text-muted group-hover:text-purple-400 transition-colors" />
        <span className="text-[10px] font-bold text-foreground/80">{stats.ram_usage}%</span>
      </div>
    </div>
  );
};
