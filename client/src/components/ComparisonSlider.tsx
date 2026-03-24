import React, { useState, useRef, useLayoutEffect } from 'react';

interface ComparisonSliderProps {
  beforeUrl: string;
  afterUrl: string;
}

export const ComparisonSlider: React.FC<ComparisonSliderProps> = ({ beforeUrl, afterUrl }) => {
  const [position, setPosition] = useState(50);
  const [containerWidth, setContainerWidth] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!containerRef.current) return;
    
    setContainerWidth(containerRef.current.clientWidth);
    
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerWidth(entry.contentRect.width);
      }
    });

    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  const handleMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!containerRef.current) return;
    
    const rect = containerRef.current.getBoundingClientRect();
    const x = 'touches' in e ? (e as React.TouchEvent).touches[0].clientX : (e as React.MouseEvent).clientX;
    const relativeX = x - rect.left;
    const percentage = Math.max(0, Math.min(100, (relativeX / rect.width) * 100));
    
    setPosition(percentage);
  };

  return (
    <div 
      ref={containerRef}
      onMouseMove={handleMove}
      onTouchMove={handleMove}
      className="relative w-full aspect-video rounded-xl overflow-hidden cursor-col-resize select-none border border-border bg-secondary/10"
    >
      {/* After image (Full background) */}
      <img 
        src={afterUrl} 
        alt="After" 
        className="absolute inset-0 w-full h-full object-contain"
      />
      
      {/* Before image (Clipped) */}
      <div 
        className="absolute inset-0 overflow-hidden border-r-2 border-foreground"
        style={{ width: `${position}%` }}
      >
        <div style={{ width: containerWidth }}>
          <img 
            src={beforeUrl} 
            alt="Before" 
            className="w-full h-full object-contain pointer-events-none"
            loading="lazy"
          />
        </div>
        <div className="absolute top-4 left-4 px-2.5 py-1 bg-black/60 rounded-md text-[10px] font-semibold uppercase text-white tracking-wider">
          Original
        </div>
      </div>
      
      <div className="absolute top-4 right-4 px-2.5 py-1 bg-foreground rounded-md text-[10px] font-semibold uppercase text-background tracking-wider">
        Upscaled
      </div>

      {/* Slider Handle */}
      <div 
        className="absolute top-0 bottom-0 w-0.5 bg-foreground pointer-events-none"
        style={{ left: `${position}%` }}
      >
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 bg-background rounded-full border-2 border-foreground shadow-lg flex items-center justify-center">
          <div className="flex space-x-0.5">
            <div className="w-0.5 h-2.5 bg-foreground/50 rounded-full" />
            <div className="w-0.5 h-2.5 bg-foreground/50 rounded-full" />
          </div>
        </div>
      </div>
    </div>
  );
};
