import {Handle, Position} from "@xyflow/react";
import {Plus} from "lucide-react";
import type {VariantNodeData} from "@/shared/presentation/flow/types.ts";
import {Input} from "@/shared/components/ui/input";
import {cn} from "@/shared/lib/utils";
import {SlotRow} from "./SlotRow.tsx";

export function VariantFlowNode({data, selected}: { data: VariantNodeData; selected?: boolean }) {
  const editable = !!data.editable;

  const addVariant = () => {
    const i = data.term.variants.length;
    const id = `${data.term.id}-field-${i}-${Date.now()}`;
    data.onChange?.({variants: [...data.term.variants, {label: `l${i + 1}`, term: {id, kind: "Var", name: "x"}}]} as any);
  };

  const removeVariant = (index: number) => {
    data.onChange?.({variants: data.term.variants.filter((_, i) => i !== index)} as any);
  };

  const renameVariant = (index: number, label: string) => {
    data.onChange?.({variants: data.term.variants.map((v, i) => (i === index ? {...v, label} : v))} as any);
  };

  return (
    <div className={cn(
      "min-w-56 rounded-xl border-2 bg-gradient-to-br from-card to-fuchsia-500/5 text-card-foreground shadow-lg transition-all duration-150",
      selected
        ? "border-fuchsia-500 shadow-fuchsia-500/20"
        : "border-fuchsia-500/30",
    )}>
      <Handle type="target" position={Position.Top}
        className="!w-2.5 !h-2.5 !bg-fuchsia-500 !border-2 !border-background"/>

      <div className="px-4 pt-4 pb-3 flex items-center gap-2 border-b border-fuchsia-500/15">
        <span className="text-sm font-bold text-fuchsia-600 dark:text-fuchsia-400">[l=]</span>
        <span className="text-xs font-semibold text-fuchsia-600 dark:text-fuchsia-400">Variant</span>
      </div>

      <div className="flex flex-col gap-1 px-4 pt-3 empty:hidden">
        {editable && (
          <button type="button" onClick={addVariant}
            className="flex items-center gap-1 text-xs font-medium text-fuchsia-600 dark:text-fuchsia-400 hover:underline">
            <Plus className="h-3 w-3"/> add variant
          </button>
        )}
      </div>

      <SlotRow
        className="border-fuchsia-500/15" boxClassName="border-fuchsia-200 dark:border-fuchsia-800" labelClassName="text-fuchsia-600 dark:text-fuchsia-400" handleClassName="!w-3 !h-3 !bg-fuchsia-500 !border-2 !border-background"
        slots={[
          ...data.term.variants.map((v, i) => ({
            id: `field-${i}`,
            label: editable
              ? <Input value={v.label} onChange={(e) => renameVariant(i, e.target.value)} className="h-6 w-16 font-mono text-xs"/>
              : <code className="font-mono">{v.label}</code>,
            onRemove: editable ? () => removeVariant(i) : undefined,
            removeTitle: "Remove variant",
          })),
          {id: "type", label: "as type"},
        ]}
      />
    </div>
  );
}
