import { cn } from '@/lib/utils';

interface LEDProps {
  isOn: boolean;
  color?: 'green' | 'red' | 'yellow' | 'blue';
  label?: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function LED({ isOn, color = 'green', label, className, size = 'md' }: LEDProps) {
  const sizeClass = {
    sm: 'w-3 h-3',
    md: 'w-4 h-4',
    lg: 'w-6 h-6'
  }[size];

  const colorStyles = {
    green: {
      on: 'bg-[hsl(120,100%,50%)] shadow-[0_0_10px_hsl(120,100%,50%)] border-[hsl(120,80%,40%)]',
      off: 'bg-[hsl(120,30%,20%)] border-[hsl(120,20%,15%)]'
    },
    red: {
      on: 'bg-[hsl(0,100%,50%)] shadow-[0_0_10px_hsl(0,100%,50%)] border-[hsl(0,80%,40%)]',
      off: 'bg-[hsl(0,30%,20%)] border-[hsl(0,20%,15%)]'
    },
    yellow: {
      on: 'bg-[hsl(60,100%,50%)] shadow-[0_0_10px_hsl(60,100%,50%)] border-[hsl(60,80%,40%)]',
      off: 'bg-[hsl(60,30%,20%)] border-[hsl(60,20%,15%)]'
    },
    blue: {
      on: 'bg-[hsl(200,100%,50%)] shadow-[0_0_10px_hsl(200,100%,50%)] border-[hsl(200,80%,40%)]',
      off: 'bg-[hsl(200,30%,20%)] border-[hsl(200,20%,15%)]'
    }
  }[color];

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div 
        className={cn(
          "rounded-full border-2 transition-all duration-100",
          sizeClass,
          isOn ? colorStyles.on : colorStyles.off
        )}
      >
        <div className="w-[40%] h-[40%] bg-white/40 rounded-full ml-[15%] mt-[15%]" />
      </div>
      {label && <span className="text-xs font-bold uppercase text-muted-foreground">{label}</span>}
    </div>
  );
}
