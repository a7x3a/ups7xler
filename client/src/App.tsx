import React, { useEffect, useRef, useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Header } from './components/Header.tsx';
import { UploadSection } from './components/UploadSection.tsx';
import { JobList } from './components/JobList.tsx';
import { ComparisonSlider } from './components/ComparisonSlider.tsx';
import { useJobStore, type Job } from './store/jobStore.ts';
import { useJobs } from './hooks/useJobs.ts';
import { X, Trash2, Terminal } from 'lucide-react';
import './i18n/i18n';

const App: React.FC = () => {
  const { t } = useTranslation();
  const { jobs: localJobs, selectedJobId, setSelectedJobId, clearJobs } = useJobStore();
  const { data: fetchedJobs = [] } = useJobs();
  const [logs, setLogs] = useState<string[]>([]);
  const logsEndRef = useRef<HTMLDivElement>(null);

  // Merge local uploading jobs with fetched jobs
  const allJobs: Job[] = useMemo(() => {
    const uploading = localJobs.filter(j => j.status === 'uploading' || (j.status === 'failed' && j.id.startsWith('upload-')));
    return [...uploading, ...fetchedJobs.slice().reverse()];
  }, [localJobs, fetchedJobs]);

  // Find selectedJob from merged list (fetched jobs have outputUrl)
  const selectedJob = allJobs.find(j => j.id === selectedJobId);

  useEffect(() => {
    const api = (window as any).electronAPI;
    if (api?.onBackendLog) {
      api.onBackendLog((log: string) => {
        // Filter out polling noise
        if (log.includes('GET /upscale/stats') || log.includes('GET /upscale/jobs')) {
          return;
        }
        setLogs(prev => [...prev.slice(-99), log]);
      });
    }
  }, []);

  // Removed auto-scroll on logs change as requested

  return (
    <div className="h-screen w-full bg-background text-foreground flex flex-col overflow-hidden">
      <div className="flex-none px-6 py-4 border-b border-border">
        <Header />
      </div>

      <div className="flex-1 overflow-hidden">
        <div className="h-full flex flex-col md:flex-row">
          
          <main className="flex-1 p-6 overflow-y-auto border-r border-border flex flex-col">
            <div className="max-w-xl mx-auto w-full space-y-6 flex-none">
              <UploadSection />
            </div>

            <div className="max-w-xl mx-auto w-full mt-6 flex-1 flex flex-col min-h-[180px]">
              <div className="flex items-center space-x-2 mb-2">
                <Terminal className="w-3.5 h-3.5 text-muted" />
                <h3 className="text-[10px] font-semibold uppercase tracking-wider text-muted">Backend Logs</h3>
              </div>
              <div className="flex-1 bg-primary/5 rounded-lg border border-border p-3 overflow-y-auto font-mono text-[10px] leading-relaxed text-muted space-y-0.5">
                {logs.length === 0 ? (
                  <span className="opacity-50 italic">Awaiting AI backend logs...</span>
                ) : (
                  logs.map((log, i) => (
                    <div key={i} className={`whitespace-pre-wrap break-all ${log.includes('ER') || log.includes('fail') || log.includes('Error') ? 'text-red-500' : 'text-foreground/70'}`}>
                      {log.trim()}
                    </div>
                  ))
                )}
                <div ref={logsEndRef} />
              </div>
            </div>
          </main>

          <aside className="w-full md:w-80 flex flex-col bg-secondary/5">
            <div className="flex-none px-4 py-3 flex items-center justify-between border-b border-border bg-background">
              <h2 className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                {t('job_list')}
              </h2>
              {allJobs.length > 0 && (
                <button 
                  onClick={clearJobs}
                  className="p-1 hover:bg-red-500/10 text-muted hover:text-red-500 rounded transition-colors"
                  title="Clear History"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            
            <div className="flex-1 overflow-y-auto p-3">
              <JobList />
            </div>
          </aside>
          
        </div>
      </div>

      {/* Preview Modal */}
      {selectedJob && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/80"
          onClick={() => setSelectedJobId(null)}
        >
          <div 
            className="relative w-full max-w-4xl bg-background rounded-xl overflow-hidden shadow-2xl border border-border flex flex-col max-h-[85vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex-none px-4 py-3 border-b border-border flex items-center justify-between">
              <h3 className="text-sm font-semibold text-foreground truncate">
                {selectedJob.originalName}
              </h3>
              <button 
                onClick={() => setSelectedJobId(null)}
                className="p-1.5 hover:bg-secondary rounded-md transition-colors text-muted hover:text-foreground"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            
            <div className="flex-1 p-4 flex items-center justify-center min-h-0 overflow-hidden">
              {selectedJob.originalUrl && selectedJob.outputUrl ? (
                <ComparisonSlider 
                  beforeUrl={selectedJob.originalUrl} 
                  afterUrl={selectedJob.outputUrl} 
                />
              ) : (
                <div className="text-sm text-muted animate-pulse">
                   Processing... Preview will appear when done.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;

