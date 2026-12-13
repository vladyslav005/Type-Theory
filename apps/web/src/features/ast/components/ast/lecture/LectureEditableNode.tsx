import {useState} from "react";
import {useTranslation} from "react-i18next";
import {Handle, Position} from "@xyflow/react";
import {NODE_ACTION, NodeActions} from "@/features/ast/components/ast/flow/NodeActions.tsx";
import {Pencil} from "lucide-react";
import {cn} from "@/shared/lib/utils.ts";
import {lectureLabel, lectureSlots, TYPE_SLOTS} from "./lectureTree.ts";

const SLOT_LABELS: Record<string, string> = {
  term: "term", body: "body", value: "value", left: "fn", right: "arg", condition: "cond", then: "then", else: "else",
  variable: "scrutinee", "inl-term": "inl", "inr-term": "inr", tuple: "tuple", first: "1st", second: "2nd",
  leftOperand: "left", rightOperand: "right", head: "head", tail: "tail",
};

// The single text field a double-click edits, per node kind.
function editableField(term: any): {key: string; value: string; parse: (text: string) => unknown} | undefined {
  switch (term?.kind) {
    case "Var": return {key: "name", value: term.name, parse: (text) => text};
    case "Abs": return {key: "param", value: term.param, parse: (text) => text};
    case "Lit": return {key: "value", value: String(term.value), parse: (text) => text};
    case "Let": return {key: "name", value: term.name, parse: (text) => text};
    case "TypeAbs": return {key: "typeParam", value: term.typeParam, parse: (text) => text};
    case "RecordProjection": return {key: "label", value: term.label, parse: (text) => text};
    case "TupleProjection": return {key: "index", value: String(term.index), parse: (text) => Math.max(1, Number(text) || 1)};
    default: return undefined;
  }
}

const LITERAL_CHOICES = ["0", "true", "false"];

// A lecture-style node in the AST editor: the textbook label, open child slots as dots to drag from,
// and, when selected, a toolbar above it: "Edit" (or a double-click) to rename, and "insert a node above".
export function LectureEditableNode({data, selected}: {data: any; selected?: boolean}) {
  const {t} = useTranslation();
  const term = data?.term;
  const field = editableField(term);
  const [draft, setDraft] = useState<string | undefined>();
  // The viewer's "def" slot (unfolding a global name) has no place in the editor.
  const slots = lectureSlots(term).filter((slot) => !TYPE_SLOTS.has(slot) && slot !== "def");
  const isProgram = term?.kind === "Program";

  const commit = (text = draft) => {
    if (field && text !== undefined && text.trim() !== "" && text !== field.value) data.onChange?.({[field.key]: field.parse(text.trim())});
    setDraft(undefined);
  };
  const editable = !!field && !!data.onChange;

  return (
    <div
      onDoubleClick={editable ? () => setDraft(field!.value) : undefined}
      title={editable ? t("astEditor.lectureRename") : undefined}
      className={cn(
        "relative rounded-md border px-1.5 font-serif italic text-xl leading-8 text-foreground whitespace-nowrap transition-colors",
        selected ? "border-sky-500 bg-sky-500/10" : "border-transparent hover:border-border",
        isProgram && "not-italic font-sans text-xs leading-7 text-muted-foreground border-dashed border-muted-foreground/40",
      )}
    >
      {!isProgram && <Handle type="target" position={Position.Top} className="!h-2 !w-2 !min-h-0 !min-w-0 !border !border-background !bg-muted-foreground/60"/>}
      {draft !== undefined ? (
        <span className="nodrag nopan inline-flex flex-col items-center gap-1 py-1 not-italic">
          <input
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => commit()}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === "Enter") commit();
              if (e.key === "Escape") setDraft(undefined);
            }}
            className="w-24 rounded border bg-background px-1 font-mono text-sm outline-none focus:ring-1 focus:ring-ring"
          />
          {term?.kind === "Lit" && (
            <span className="flex gap-1">
              {LITERAL_CHOICES.map((choice) => (
                <button
                  key={choice}
                  type="button"
                  // mousedown would blur the input and commit the half-typed text first
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => commit(choice)}
                  className="rounded border bg-background px-1.5 font-mono text-xs leading-5 hover:bg-muted"
                >
                  {choice}
                </button>
              ))}
            </span>
          )}
        </span>
      ) : isProgram ? t("astEditor.lectureProgram") : lectureLabel(term)}
      {draft === undefined && (
        <NodeActions selected={selected} onWrap={data.onWrap} onDelete={data.onDelete}>
          {editable && (
            <button type="button" onClick={() => setDraft(field!.value)} className={NODE_ACTION}>
              <Pencil className="h-3 w-3"/>
              {t("astEditor.lectureEdit")}
            </button>
          )}
        </NodeActions>
      )}
      {slots.map((slot, i) => (
        <Handle
          key={slot}
          type="source"
          position={Position.Bottom}
          id={slot}
          title={SLOT_LABELS[slot] ?? slot}
          style={{left: `${((i + 1) / (slots.length + 1)) * 100}%`}}
          className="!h-2 !w-2 !min-h-0 !min-w-0 !border !border-background !bg-sky-500"
        />
      ))}
    </div>
  );
}
