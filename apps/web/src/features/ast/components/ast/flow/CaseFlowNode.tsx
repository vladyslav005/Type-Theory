import {Handle, Position} from "@xyflow/react";
import type {CaseNodeData} from "@/shared/presentation/flow/types.ts";
import {Input} from "@/shared/components/ui/input";
import {cn} from "@/shared/lib/utils";
import {SlotRow} from "./SlotRow.tsx";

export function CaseFlowNode({data, selected}: { data: CaseNodeData; selected?: boolean }) {
  const editable = !!data.editable;

  const renameInl = (variable: string) => data.onChange?.({inl: {...data.term.inl, variable}} as any);
  const renameInr = (variable: string) => data.onChange?.({inr: {...data.term.inr, variable}} as any);

  return (
    <div className={cn(
      "min-w-64 rounded-xl border-2 bg-gradient-to-br from-card to-indigo-500/5 text-card-foreground shadow-lg transition-all duration-150",
      selected
        ? "border-indigo-500 shadow-indigo-500/20"
        : "border-indigo-500/30",
    )}>
      <div className="relative">
        <Handle type="target" position={Position.Top}
          className="!w-2.5 !h-2.5 !bg-indigo-500 !border-2 !border-background"/>
      </div>

      <div className="px-4 pt-4 pb-3 flex items-center gap-2 border-b border-indigo-500/15">
        <span className="text-sm font-bold text-indigo-600 dark:text-indigo-400">case</span>
        <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">Case (sum)</span>
      </div>

      <SlotRow
        className="border-indigo-500/15" boxClassName="border-indigo-200 dark:border-indigo-800" labelClassName="text-indigo-600 dark:text-indigo-400" handleClassName="!w-3 !h-3 !bg-indigo-500 !border-2 !border-background"
        slots={[
          {id: "variable", label: "of"},
          {id: "inl-term", label: editable
            ? <>inl <Input value={data.term.inl.variable} onChange={(e) => renameInl(e.target.value)} className="h-6 w-12 font-mono text-xs"/> ⇒</>
            : <code className="font-mono">inl {data.term.inl.variable} ⇒</code>},
          {id: "inr-term", label: editable
            ? <>inr <Input value={data.term.inr.variable} onChange={(e) => renameInr(e.target.value)} className="h-6 w-12 font-mono text-xs"/> ⇒</>
            : <code className="font-mono">inr {data.term.inr.variable} ⇒</code>},
        ]}
      />
    </div>
  );
}
