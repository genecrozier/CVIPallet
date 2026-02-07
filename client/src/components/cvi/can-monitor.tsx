import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useEffect, useRef } from 'react';

export interface CANMessage {
  id: number;
  timestamp: string;
  cobId: string;
  dlc: number;
  data: string[]; // Hex strings
  type: 'TX' | 'RX';
}

interface CANMonitorProps {
  messages: CANMessage[];
  className?: string;
}

export function CANMonitor({ messages, className }: CANMonitorProps) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <div className={cn("flex flex-col gap-1 h-full font-mono text-xs", className)}>
      <div className="bg-panel-border text-white px-2 py-1 flex justify-between font-bold text-[10px] uppercase">
        <span className="w-16">Time</span>
        <span className="w-8">Dir</span>
        <span className="w-12">COB-ID</span>
        <span className="w-8">DLC</span>
        <span className="flex-1">Data (Hex)</span>
      </div>
      
      <ScrollArea className="flex-1 bg-white border-2 border-panel-shadow cvi-inset">
        <div className="p-1 min-w-full">
          {messages.map((msg) => (
            <div 
              key={msg.id} 
              className={cn(
                "flex border-b border-gray-100 hover:bg-blue-50 cursor-pointer py-0.5",
                msg.type === 'TX' ? "text-blue-700" : "text-green-700"
              )}
            >
              <span className="w-16 text-gray-500">{msg.timestamp}</span>
              <span className="w-8 font-bold">{msg.type}</span>
              <span className="w-12">{msg.cobId}</span>
              <span className="w-8">{msg.dlc}</span>
              <span className="flex-1 tracking-wider">{msg.data.join(' ')}</span>
            </div>
          ))}
          <div ref={endRef} />
        </div>
      </ScrollArea>
    </div>
  );
}
