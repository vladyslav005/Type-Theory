import {useContext} from "react";
import {useTranslation} from "react-i18next";
import {Handle, Position, useNodeConnections, useNodeId} from "@xyflow/react";
import {AddChildContext} from "./addChildContext.ts";

type LimitedHandleProps = {
  id: string;
  type: "source" | "target";
  position: Position;
  maxConnections?: number;
  className?: string;
};

// Where the "+" sits next to an empty source handle, just outside the card edge.
const PLUS_PLACEMENT: Record<Position, string> = {
  [Position.Right]: "-right-7 top-1/2 -translate-y-1/2",
  [Position.Left]: "-left-7 top-1/2 -translate-y-1/2",
  [Position.Bottom]: "-bottom-7 left-1/2 -translate-x-1/2",
  [Position.Top]: "-top-7 left-1/2 -translate-x-1/2",
};

export function LimitedHandle({
                                id,
                                type,
                                position,
                                maxConnections = 1,
                                className,
                              }: LimitedHandleProps) {
  const {t} = useTranslation();
  const nodeId = useNodeId();
  const addChild = useContext(AddChildContext);
  const connections = useNodeConnections({
    handleId: id,
    handleType: type,
  });

  return (
    <>
      <Handle
        id={id}
        className={className}
        type={type}
        position={position}
        isConnectable={connections.length < maxConnections}
      />
      {addChild && nodeId && type === "source" && connections.length < maxConnections && (
        <button
          type="button"
          title={t("astEditor.slotAdd")}
          aria-label={t("astEditor.slotAdd")}
          onClick={(e) => { e.stopPropagation(); addChild(nodeId, id, e.clientX, e.clientY); }}
          className={`nodrag nopan absolute z-10 flex h-4 w-4 items-center justify-center rounded border border-dashed border-sky-500/70 bg-background font-mono text-[11px] leading-none text-sky-700 transition-colors hover:bg-sky-500/10 dark:text-sky-300 ${PLUS_PLACEMENT[position]}`}
        >
          +
        </button>
      )}
    </>
  );
}
