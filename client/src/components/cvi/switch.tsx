import { cn } from "@/lib/utils";

interface SwitchProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label?: string;
  vertical?: boolean;
}

export function ToggleSwitch({ checked, onCheckedChange, label, vertical = false }: SwitchProps) {
  return (
    <div className={cn("flex flex-col items-center gap-2", vertical ? "flex-col" : "flex-row")}>
      <button
        onClick={() => onCheckedChange(!checked)}
        className={cn(
          "relative w-12 h-6 rounded-sm border-2 border-panel-shadow shadow-inner transition-colors",
          checked ? "bg-primary/20" : "bg-panel-border/20"
        )}
      >
        <div
          className={cn(
            "absolute top-0.5 bottom-0.5 w-5 bg-panel border-t border-l border-panel-highlight border-b border-r border-panel-shadow shadow-md transition-all duration-100 ease-out",
            checked ? "left-[calc(100%-1.375rem)] bg-primary" : "left-0.5 bg-gray-300"
          )}
        >
          {/* Grip lines */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex gap-[2px]">
            <div className="w-[1px] h-3 bg-black/20" />
            <div className="w-[1px] h-3 bg-black/20" />
            <div className="w-[1px] h-3 bg-black/20" />
          </div>
        </div>
      </button>
      {label && <span className="text-xs font-bold uppercase text-muted-foreground">{label}</span>}
    </div>
  );
}
