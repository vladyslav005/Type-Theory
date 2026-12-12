import type { Edge } from "@xyflow/react";
import type { AstFlowNode } from "@/shared/presentation/flow/types.ts";
import { layoutLectureTree, lectureSlots } from "@/features/ast/components/ast/lecture/lectureTree.ts";

const CARD_WIDTH = 280;
const CARD_HEIGHT = 200;

const cardSize = (node: AstFlowNode) => ({
  width: node.measured?.width ?? CARD_WIDTH,
  height: node.measured?.height ?? CARD_HEIGHT,
});

const indexed = (prefix: string, items: unknown[] | undefined) => (items ?? []).map((_, i) => `${prefix}-${i}`);

// A card's child slots left to right, as its slot row shows them.
function cardSlots(term: any): string[] {
  switch (term?.kind) {
    case "Program": return ["global-decl", "term"];
    case "FunDecl":
    case "VarDecl": return ["type", "value"];
    case "TypeAliasDecl": return ["type"];
    case "TyArrow":
    case "KindArrow": return ["from", "to"];
    case "SumType": return ["left", "right"];
    case "TupleType": return indexed("el", term.elements);
    case "RecordType": return indexed("field", term.fields);
    case "VariantType": return indexed("field", term.variants);
    case "TyConstructorApp":
    case "TyIndexApp": return ["func", "arg"];
    case "TyConstructorAbs": return ["paramKind", "body"];
    case "TyPi": return ["paramType", "body"];
    case "TyForall":
    case "RecursiveType": return ["type"];
    case "ListType": return ["elementType"];
    default: return lectureSlots(term);
  }
}

// Cards as top-down trees, the same layout as the lecture tree. With `around`, only that node's tree moves and its root stays put.
export function layoutCardTrees(nodes: AstFlowNode[], edges: Edge[], around?: string): {nodes: AstFlowNode[]; edges: Edge[]} {
  const options = {hGap: 40, vGap: 80, size: cardSize, slotsOf: cardSlots};
  if (!around) return {nodes: layoutLectureTree(nodes, edges, options).nodes, edges};

  const component = new Set([around]);
  const queue = [around];
  while (queue.length > 0) {
    const id = queue.shift()!;
    for (const edge of edges) {
      const other = edge.source === id ? edge.target : edge.target === id ? edge.source : undefined;
      if (other && !component.has(other)) {
        component.add(other);
        queue.push(other);
      }
    }
  }
  const part = nodes.filter((node) => component.has(node.id));
  const partEdges = edges.filter((edge) => component.has(edge.source) && component.has(edge.target));
  const targets = new Set(partEdges.map((edge) => edge.target));
  const root = part.find((node) => !targets.has(node.id));
  const laid = new Map(layoutLectureTree(part, partEdges, options).nodes.map((node) => [node.id, node.position]));
  const anchor = root && laid.get(root.id);
  const dx = root && anchor ? root.position.x - anchor.x : 0;
  const dy = root && anchor ? root.position.y - anchor.y : 0;
  return {
    nodes: nodes.map((node) => {
      const position = laid.get(node.id);
      return position ? {...node, position: {x: position.x + dx, y: position.y + dy}} : node;
    }),
    edges,
  };
}
