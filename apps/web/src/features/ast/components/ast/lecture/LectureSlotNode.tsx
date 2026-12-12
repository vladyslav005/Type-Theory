import {Handle, Position} from "@xyflow/react";
import {useTranslation} from "react-i18next";

// An empty child slot in the editable lecture tree; the editor opens its add menu on click.
export function LectureSlotNode({data}: {data: {label: string}}) {
  const {t} = useTranslation();
  return (
    <div
      title={t("astEditor.slotAdd")}
      className="flex h-6 cursor-pointer items-center whitespace-nowrap rounded-md border border-dashed border-sky-500/70 bg-background px-1.5 font-mono text-xs text-sky-700 transition-colors hover:bg-sky-500/10 dark:text-sky-300"
    >
      <Handle type="target" position={Position.Top} isConnectable={false} className="!opacity-0"/>
      {data.label}
    </div>
  );
}
