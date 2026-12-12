import {Handle, Position} from "@xyflow/react";
import type {TypeAliasDeclNodeData} from "@/shared/presentation/flow/types.ts";
import {typeToString} from "@vladyslav005/tt-core";
import {Input} from "@/shared/components/ui/input";
import {cn} from "@/shared/lib/utils";
import {SlotRow} from "./SlotRow.tsx";

export function TypeAliasDeclFlowNode({data, selected}: { data: TypeAliasDeclNodeData; selected?: boolean }) {
  return (
    <div className={cn(
      "min-w-60 rounded-xl border-2 bg-gradient-to-br from-card to-yellow-500/5 text-card-foreground shadow-lg transition-all duration-150",
      selected
        ? "border-yellow-500 shadow-yellow-500/20"
        : "border-yellow-500/30",
    )}>
      <Handle type="target" position={Position.Top}
        className="!w-2.5 !h-2.5 !bg-yellow-500 !border-2 !border-background"/>

      {/* Header */}
      <div className="px-4 pt-4 pb-3 flex items-center gap-2 border-b border-yellow-500/15">
        <span className="text-sm font-bold text-yellow-600 dark:text-yellow-400">typedef</span>
        <span className="text-xs font-semibold text-yellow-600 dark:text-yellow-400">Type Alias</span>
      </div>

      {/* Body */}
      <div className="p-4 space-y-3">
        <div>
          <label className="mb-1 block text-xs font-medium text-muted-foreground">Name</label>
          <div className="rounded-lg border-2 border-yellow-200 dark:border-yellow-800 bg-yellow-50 dark:bg-yellow-950/30 px-3 py-2">
            {data.editable ? (
              <Input
                value={data.term.name}
                onChange={(e) => data.onChange?.({name: e.target.value} as any)}
                className="h-7 text-sm font-bold font-mono text-yellow-700 dark:text-yellow-300"
              />
            ) : (
              <code className="text-sm font-bold font-mono text-yellow-700 dark:text-yellow-300">{data.term.name}</code>
            )}
          </div>
        </div>

        {!data.editable && (
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">= Type</label>
            <div className="rounded-lg border border-yellow-200 dark:border-yellow-800 bg-background px-3 py-2">
              <code className="text-xs font-mono text-foreground/80">{typeToString(data.term.type)}</code>
            </div>
          </div>
        )}
      </div>

      <SlotRow
        className="border-yellow-500/15" boxClassName="border-yellow-200 dark:border-yellow-800" labelClassName="text-yellow-600 dark:text-yellow-400" handleClassName="!w-3 !h-3 !bg-yellow-500 !border-2 !border-background"
        slots={[{id: "type", label: "= type"}]}
      />
    </div>
  );
}
