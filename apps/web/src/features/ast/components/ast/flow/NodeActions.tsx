import type {ComponentType, ReactNode} from "react";
import {useTranslation} from "react-i18next";
import {NodeToolbar, Position} from "@xyflow/react";
import {ArrowUpToLine, Trash2} from "lucide-react";

export const NODE_ACTION = "flex h-6 items-center gap-1 rounded px-1.5 text-xs not-italic font-sans text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground";

// The selected node's toolbar, above it and unscaled by zoom: the node's own actions, "insert a node above", delete.
export function NodeActions({selected, onWrap, onDelete, children}: {
  selected?: boolean;
  onWrap?: (clientX: number, clientY: number) => void;
  onDelete?: () => void;
  children?: ReactNode;
}) {
  const {t} = useTranslation();
  if (!selected || (!onWrap && !onDelete && !children)) return null;
  return (
    <NodeToolbar position={Position.Top} offset={6} className="flex items-center gap-0.5 rounded-md border bg-popover p-0.5 text-popover-foreground shadow-sm">
      {children}
      {onWrap && (
        <button type="button" onClick={(e) => onWrap(e.clientX, e.clientY)} className={NODE_ACTION}>
          <ArrowUpToLine className="h-3 w-3"/>
          {t("astEditor.wrapAbove")}
        </button>
      )}
      {onDelete && (
        <button type="button" onClick={onDelete} className={`${NODE_ACTION} hover:text-destructive`}>
          <Trash2 className="h-3 w-3"/>
          {t("astEditor.delete")}
        </button>
      )}
    </NodeToolbar>
  );
}

// A card with that toolbar; the editor passes `onWrap` in the node's data.
// eslint-disable-next-line react-refresh/only-export-components -- a wrapper for the card components, kept beside the toolbar
export function withNodeActions<P extends {data: any; selected?: boolean}>(Card: ComponentType<P>): ComponentType<P> {
  return function CardWithActions(props: P) {
    return (
      <>
        <NodeActions selected={props.selected} onWrap={props.data?.onWrap} onDelete={props.data?.onDelete}/>
        <Card {...props}/>
      </>
    );
  };
}
