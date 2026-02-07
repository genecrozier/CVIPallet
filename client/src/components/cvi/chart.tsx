import { LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer } from 'recharts';
import { cn } from '@/lib/utils';

interface ScopeChartProps {
  data: any[];
  dataKey: string;
  color?: string;
  className?: string;
  label?: string;
  min?: number;
  max?: number;
}

export function ScopeChart({ 
  data, 
  dataKey, 
  color = "hsl(120, 100%, 50%)", 
  className,
  label,
  min = 0,
  max = 100
}: ScopeChartProps) {
  return (
    <div className={cn("flex flex-col gap-1 h-full", className)}>
      {label && <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{label}</div>}
      <div className="flex-1 bg-black border-2 border-panel-shadow p-2 rounded-sm cvi-inset overflow-hidden relative">
        {/* CRT Grid effect */}
        <div className="absolute inset-0 pointer-events-none z-10 opacity-20" 
             style={{ 
               backgroundImage: `linear-gradient(to right, #333 1px, transparent 1px),
                                 linear-gradient(to bottom, #333 1px, transparent 1px)`,
               backgroundSize: '20px 20px'
             }} 
        />
        
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#333" />
            <YAxis 
              domain={[min, max]} 
              hide={true} 
            />
            <Line 
              type="monotone" 
              dataKey={dataKey} 
              stroke={color} 
              strokeWidth={2} 
              dot={false}
              isAnimationActive={false} // Performance for real-time
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
