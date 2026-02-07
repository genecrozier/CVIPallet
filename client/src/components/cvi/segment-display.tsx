import { cn } from '@/lib/utils';

interface SegmentDisplayProps {
  value: string | number;
  digits?: number;
  label?: string;
  className?: string;
  color?: string;
}

export function SegmentDisplay({ value, digits = 4, label, className, color = 'hsl(120, 100%, 50%)' }: SegmentDisplayProps) {
  // Format value to fixed length, pad start with space or 0
  const formattedValue = String(value).padStart(digits, ' '); 

  return (
    <div className={cn("inline-flex flex-col gap-1", className)}>
      {label && <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{label}</span>}
      <div className="bg-black border-2 border-panel-shadow p-1 px-2 rounded-sm shadow-inner cvi-inset">
        <span 
          className="font-display text-xl tracking-widest"
          style={{ 
            color: color,
            textShadow: `0 0 5px ${color}`
          }}
        >
          {formattedValue}
        </span>
      </div>
    </div>
  );
}
