import { useState, useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

interface KnobProps {
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  label?: string;
  size?: number;
  units?: string;
  className?: string;
}

export function Knob({ 
  value, 
  min, 
  max, 
  onChange, 
  label, 
  size = 64,
  units,
  className 
}: KnobProps) {
  const [isDragging, setIsDragging] = useState(false);
  const knobRef = useRef<HTMLDivElement>(null);
  const startYRef = useRef<number>(0);
  const startValueRef = useRef<number>(0);

  // Convert value to degrees (approx -135 to 135)
  const angle = ((value - min) / (max - min)) * 270 - 135;

  const handlePointerDown = (e: React.PointerEvent) => {
    setIsDragging(true);
    startYRef.current = e.clientY;
    startValueRef.current = value;
    (e.target as Element).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging) return;
    
    const deltaY = startYRef.current - e.clientY;
    const range = max - min;
    const sensitivity = 200; // pixels for full range
    
    let newValue = startValueRef.current + (deltaY / sensitivity) * range;
    newValue = Math.min(Math.max(newValue, min), max);
    
    onChange(newValue);
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    setIsDragging(false);
    (e.target as Element).releasePointerCapture(e.pointerId);
  };

  return (
    <div className={cn("flex flex-col items-center gap-2 select-none", className)}>
      <div 
        ref={knobRef}
        className="relative rounded-full bg-panel shadow-md border-2 border-panel-highlight cursor-ns-resize touch-none active:scale-95 transition-transform"
        style={{ width: size, height: size }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
      >
        {/* Knob texture */}
        <div className="absolute inset-1 rounded-full border border-panel-shadow bg-gradient-to-br from-panel-highlight/20 to-panel-shadow/20" />
        
        {/* Indicator Line */}
        <div 
          className="absolute top-1/2 left-1/2 w-1 h-1/2 origin-bottom bg-primary rounded-t-sm"
          style={{ 
            transform: `translate(-50%, -100%) rotate(${angle}deg)`,
            height: '40%'
          }}
        >
          <div className="w-full h-2 bg-white rounded-t-sm" />
        </div>

        {/* Center Screw */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-panel-border shadow-inner" />
      </div>
      
      {(label || units) && (
        <div className="text-center">
          {label && <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{label}</div>}
          <div className="font-mono text-sm bg-input px-1 border border-panel-shadow inset-shadow-sm min-w-[3rem]">
            {value.toFixed(1)}{units}
          </div>
        </div>
      )}
    </div>
  );
}
