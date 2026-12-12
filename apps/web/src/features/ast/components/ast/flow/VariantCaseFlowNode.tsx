import {Handle, Position} from "@xyflow/react";
import {Plus} from "lucide-react";
import type {VariantCaseNodeData} from "@/shared/presentation/flow/types.ts";
import {Input} from "@/shared/components/ui/input";
import {cn} from "@/shared/lib/utils";
import {SlotRow} from "./SlotRow.tsx";

export function VariantCaseFlowNode({data, selected}: { data: VariantCaseNodeData; selected?: boolean }) {
  const editable = !!data.editable;

  const addCase = () => {
    const i = data.term.cases.length;
    const id = `${data.term.id}-case-${i}-${Date.now()}`;
    data.onChange?.({
      cases: [...data.term.cases, {label: `l${i + 1}`, variable: "x", body: {id, kind: "Var", name: "x"}}],
    } as any);
  };

  const removeCase = (index: number) => {
    data.onChange?.({cases: data.term.cases.filter((_, i) => i !== index)} as any);
  };

  const patchCase = (index: number, patch: Partial<{label: string; variable: string}>) => {
    data.onChange?.({cases: data.term.cases.map((c, i) => (i === index ? {...c, ...patch} : c))} as any);
  };

  return (
    <div className={cn(
      "min-w-64 rounded-xl border-2 bg-gradient-to-br from-card to-violet-500/5 text-card-foreground shadow-lg transition-all duration-150",
      selected
        ? "border-violet-500 shadow-violet-500/20"
        : "border-violet-500/30",
    )}>
      <Handle type="target" position={Position.Top}
        className="!w-2.5 !h-2.5 !bg-violet-500 !border-2 !border-background"/>

      <div className="px-4 pt-4 pb-3 flex items-center gap-2 border-b border-violet-500/15">
        <span className="text-sm font-bold text-violet-600 dark:text-violet-400">case</span>
        <span className="text-xs font-semibold text-violet-600 dark:text-violet-400">Case (variant)</span>
      </div>

      <div className="flex flex-col gap-1 px-4 pt-3 empty:hidden">
        {editable && (
          <button type="button" onClick={addCase}
            className="flex items-center gap-1 text-xs font-medium text-violet-600 dark:text-violet-400 hover:underline">
            <Plus className="h-3 w-3"/> add case
          </button>
        )}
      </div>

      <SlotRow
        className="border-violet-500/15" boxClassName="border-violet-200 dark:border-violet-800" labelClassName="text-violet-600 dark:text-violet-400" handleClassName="!w-3 !h-3 !bg-violet-500 !border-2 !border-background"
        slots={[
          {id: "variable", label: "of"},
          ...data.term.cases.map((c, i) => ({
            id: `case-${i}`,
            label: editable
              ? <>[<Input value={c.label} onChange={(e) => patchCase(i, {label: e.target.value})} className="h-6 w-14 font-mono text-xs"/>=<Input value={c.variable} onChange={(e) => patchCase(i, {variable: e.target.value})} className="h-6 w-12 font-mono text-xs"/>] ⇒</>
              : <code className="font-mono">[{c.label}={c.variable}] ⇒</code>,
            onRemove: editable ? () => removeCase(i) : undefined,
            removeTitle: "Remove case",
          })),
        ]}
      />
    </div>
  );
}
