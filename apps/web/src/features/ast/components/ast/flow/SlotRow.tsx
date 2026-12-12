import type {ReactNode} from "react";
import {Position} from "@xyflow/react";
import {X} from "lucide-react";
import {cn} from "@/shared/lib/utils";
import {LimitedHandle} from "./LimitedHandle.tsx";

export interface CardSlot {
  id: string;
  label: ReactNode;
  onRemove?: () => void;
  removeTitle?: string;
}

// A card's child slots as one row along its bottom, in slot order: children are laid out below in the same order,
// so edges go straight down and never cross.
export function SlotRow({slots, className, boxClassName, labelClassName, handleClassName}: {
  slots: CardSlot[];
  className?: string;
  boxClassName?: string;
  labelClassName?: string;
  handleClassName?: string;
}) {
  if (slots.length === 0) return null;
  return (
    <div className={cn("flex items-stretch gap-2 px-4 pb-4 pt-3", className)}>
      {slots.map((slot) => (
        <div key={slot.id} className={cn("relative flex min-w-14 flex-1 flex-col items-center justify-center gap-1 rounded-lg border bg-background/50 px-2 pb-3 pt-2", boxClassName)}>
          <div className={cn("flex items-center gap-1 whitespace-nowrap text-xs font-medium", labelClassName)}>
            {slot.label}
            {slot.onRemove && (
              <button type="button" title={slot.removeTitle} onClick={slot.onRemove} className="opacity-60 transition-colors hover:text-destructive hover:opacity-100">
                <X className="h-3 w-3"/>
              </button>
            )}
          </div>
          <LimitedHandle type="source" position={Position.Bottom} id={slot.id} maxConnections={1} className={handleClassName}/>
        </div>
      ))}
    </div>
  );
}
