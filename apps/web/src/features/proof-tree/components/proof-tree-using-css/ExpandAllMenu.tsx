import type {ReactNode} from "react";
import {useTranslation} from "react-i18next";
import {refKind, type RefKind, type TexTree} from "@vladyslav005/tt-core";
import {ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger} from "@/shared/components/ui/context-menu.tsx";
import {useTexRefExpansion} from "@/features/proof-tree/components/proof-tree-using-css/TexRefExpansionContext.tsx";

const ORDER: RefKind[] = ["gamma", "constraints"];

// eslint-disable-next-line react-refresh/only-export-components
export function refKindsIn(tree: TexTree | null | undefined): RefKind[] {
  const found = new Set<RefKind>();
  const walk = (node: TexTree) => {
    Object.keys(node.registry ?? {}).forEach((key) => {
      const kind = refKind(key);
      if (kind) found.add(kind);
    });
    if (found.size < ORDER.length) node.children?.forEach(walk);
  };
  if (tree) walk(tree);
  return ORDER.filter((kind) => found.has(kind));
}

export function ExpandAllMenuItems({kinds}: {kinds: RefKind[]}) {
  const {t} = useTranslation();
  const {expandAll, setExpandAll} = useTexRefExpansion();
  return kinds.map((kind) => {
    const on = expandAll.has(kind);
    return (
      <ContextMenuItem key={kind} onClick={() => setExpandAll(kind, !on)}>
        {t(`proofTreeCanvas.${on ? "collapseAll" : "expandAll"}.${kind}`)}
      </ContextMenuItem>
    );
  });
}

export function ExpandAllContextMenu({kinds, children}: {kinds: RefKind[]; children: ReactNode}) {
  if (kinds.length === 0) return <>{children}</>;
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <div className="w-full h-full">{children}</div>
      </ContextMenuTrigger>
      <ContextMenuContent>
        <ExpandAllMenuItems kinds={kinds}/>
      </ContextMenuContent>
    </ContextMenu>
  );
}
