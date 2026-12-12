import {Handle, Position} from "@xyflow/react";
import {Plus} from "lucide-react";
import type {TupleNodeData} from "@/shared/presentation/flow/types.ts";
import {cn} from "@/shared/lib/utils";
import {SlotRow} from "./SlotRow.tsx";

export function TupleFlowNode({data, selected}: { data: TupleNodeData; selected?: boolean }) {
  const editable = !!data.editable;

  const addElement = () => {
    const id = `${data.term.id}-el-${data.term.elements.length}-${Date.now()}`;
    data.onChange?.({elements: [...data.term.elements, {id, kind: "Var", name: "x"}]} as any);
  };

  const removeElement = (index: number) => {
    data.onChange?.({elements: data.term.elements.filter((_, i) => i !== index)} as any);
  };

  return (
    <div className={cn(
      "min-w-56 rounded-xl border-2 bg-gradient-to-br from-card to-lime-500/5 text-card-foreground shadow-lg transition-all duration-150",
      selected
        ? "border-lime-500 shadow-lime-500/20"
        : "border-lime-500/30",
    )}>
      <Handle type="target" position={Position.Top}
        className="!w-2.5 !h-2.5 !bg-lime-500 !border-2 !border-background"/>

      <div className="px-4 pt-4 pb-3 flex items-center gap-2 border-b border-lime-500/15">
        <span className="text-sm font-bold text-lime-600 dark:text-lime-400">⟨,⟩</span>
        <span className="text-xs font-semibold text-lime-600 dark:text-lime-400">Tuple</span>
      </div>

      <div className="flex flex-col gap-1 px-4 pt-3 empty:hidden">
        {data.term.elements.length === 0 && <div className="text-xs italic text-muted-foreground">empty tuple</div>}
        {editable && (
          <button type="button" onClick={addElement}
            className="flex items-center gap-1 text-xs font-medium text-lime-600 dark:text-lime-400 hover:underline">
            <Plus className="h-3 w-3"/> add element
          </button>
        )}
      </div>

      <SlotRow
        className="border-lime-500/15" boxClassName="border-lime-200 dark:border-lime-800" labelClassName="text-lime-600 dark:text-lime-400" handleClassName="!w-3 !h-3 !bg-lime-500 !border-2 !border-background"
        slots={data.term.elements.map((_, i) => ({
          id: `el-${i}`,
          label: `#${i + 1}`,
          onRemove: editable ? () => removeElement(i) : undefined,
          removeTitle: "Remove element",
        }))}
      />
    </div>
  );
}
