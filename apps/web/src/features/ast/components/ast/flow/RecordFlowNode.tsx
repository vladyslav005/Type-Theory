import {Handle, Position} from "@xyflow/react";
import {Plus} from "lucide-react";
import type {RecordNodeData} from "@/shared/presentation/flow/types.ts";
import {Input} from "@/shared/components/ui/input";
import {cn} from "@/shared/lib/utils";
import {SlotRow} from "./SlotRow.tsx";

export function RecordFlowNode({data, selected}: { data: RecordNodeData; selected?: boolean }) {
  const editable = !!data.editable;

  const addField = () => {
    const i = data.term.fields.length;
    const id = `${data.term.id}-field-${i}-${Date.now()}`;
    data.onChange?.({fields: [...data.term.fields, {label: `l${i + 1}`, term: {id, kind: "Var", name: "x"}}]} as any);
  };

  const removeField = (index: number) => {
    data.onChange?.({fields: data.term.fields.filter((_, i) => i !== index)} as any);
  };

  const renameField = (index: number, label: string) => {
    data.onChange?.({fields: data.term.fields.map((f, i) => (i === index ? {...f, label} : f))} as any);
  };

  return (
    <div className={cn(
      "min-w-56 rounded-xl border-2 bg-gradient-to-br from-card to-orange-500/5 text-card-foreground shadow-lg transition-all duration-150",
      selected
        ? "border-orange-500 shadow-orange-500/20"
        : "border-orange-500/30",
    )}>
      <Handle type="target" position={Position.Top}
        className="!w-2.5 !h-2.5 !bg-orange-500 !border-2 !border-background"/>

      <div className="px-4 pt-4 pb-3 flex items-center gap-2 border-b border-orange-500/15">
        <span className="text-sm font-bold text-orange-600 dark:text-orange-400">⟨l=⟩</span>
        <span className="text-xs font-semibold text-orange-600 dark:text-orange-400">Record</span>
      </div>

      <div className="flex flex-col gap-1 px-4 pt-3 empty:hidden">
        {data.term.fields.length === 0 && <div className="text-xs italic text-muted-foreground">empty record</div>}
        {editable && (
          <button type="button" onClick={addField}
            className="flex items-center gap-1 text-xs font-medium text-orange-600 dark:text-orange-400 hover:underline">
            <Plus className="h-3 w-3"/> add field
          </button>
        )}
      </div>

      <SlotRow
        className="border-orange-500/15" boxClassName="border-orange-200 dark:border-orange-800" labelClassName="text-orange-600 dark:text-orange-400" handleClassName="!w-3 !h-3 !bg-orange-500 !border-2 !border-background"
        slots={data.term.fields.map((field, i) => ({
          id: `field-${i}`,
          label: editable
            ? <Input value={field.label} onChange={(e) => renameField(i, e.target.value)} className="h-6 w-16 font-mono text-xs"/>
            : <code className="font-mono">{field.label}</code>,
          onRemove: editable ? () => removeField(i) : undefined,
          removeTitle: "Remove field",
        }))}
      />
    </div>
  );
}
