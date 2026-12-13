import type {Edge} from "@xyflow/react";
import {typeToString} from "@vladyslav005/tt-core";
import type {AstFlowGraph, AstFlowNode} from "@/shared/presentation/flow/types.ts";

const TYPE_FLOW_TYPES = new Set(["type", "kind"]);

// Edges whose label carries a binder or a field name the node label doesn't show.
const KEEP_EDGE_LABEL = /^(inl-term|inr-term|case-|field-)/;

const STATIC_SLOTS: Record<string, string[]> = {
  Program: ["term"],
  App: ["left", "right"],
  Ascribe: ["term", "type"],
  BinOp: ["leftOperand", "rightOperand"],
  Case: ["variable", "inl-term", "inr-term"],
  Cons: ["head", "tail", "type"],
  DummyAbstraction: ["paramType", "body"],
  Fix: ["term"],
  Fold: ["term", "type"],
  Unfold: ["term", "type"],
  Head: ["term", "type"],
  Tail: ["term", "type"],
  IsNil: ["term", "type"],
  Inl: ["term", "type"],
  Inr: ["term", "type"],
  Let: ["value", "body"],
  Succ: ["term"],
  Pred: ["term"],
  IsZero: ["term"],
  Not: ["term"],
  Nil: ["type"],
  RecordProjection: ["term"],
  Sequencing: ["first", "second"],
  TupleProjection: ["tuple"],
  TypeAbs: ["body"],
  TypeApp: ["term", "typeArg"],
};

export function lectureSlots(term: any): string[] {
  if (!term) return [];
  switch (term.kind) {
    case "Var":
      return [DEF_SLOT];
    case "Abs":
      return term.type ? ["paramType", "body", "type"] : ["paramType", "body"];
    case "IfCondition":
      return [
        "condition", "then",
        ...(term.elif ?? []).flatMap((_: unknown, i: number) => [`elif-${i}-condition`, `elif-${i}-then`]),
        "else",
      ];
    case "Record":
      return (term.fields ?? []).map((_: unknown, i: number) => `field-${i}`);
    case "Tuple":
      return (term.elements ?? []).map((_: unknown, i: number) => `el-${i}`);
    case "Variant":
      return [...(term.variants ?? []).map((_: unknown, i: number) => `field-${i}`), "type"];
    case "VariantCase":
      return ["variable", ...(term.cases ?? []).map((_: unknown, i: number) => `case-${i}`)];
    default:
      return STATIC_SLOTS[term.kind] ?? [];
  }
}

function safeType(type: any): string | undefined {
  try {
    return type ? typeToString(type) : undefined;
  } catch {
    return undefined;
  }
}

export function lectureLabel(term: any): string {
  if (!term) return "?";
  switch (term.kind) {
    case "Var": return term.name;
    case "Lit": return String(term.value);
    case "Abs": return `λ${term.param}`;
    case "App": return "app";
    case "DummyAbstraction": return "λ_";
    case "Let": return `let ${term.name}`;
    case "IfCondition": return "if";
    case "Inl": return "inl";
    case "Inr": return "inr";
    case "Case":
    case "VariantCase": return "case";
    case "Variant": return "variant";
    case "Ascribe": {
      const type = safeType(term.type);
      return type ? `as ${type}` : "as";
    }
    case "TupleProjection": return `.${term.index}`;
    case "RecordProjection": return `.${term.label}`;
    case "Record": return "record";
    case "Tuple": return "tuple";
    case "Sequencing": return ";";
    case "BinOp": return String(term.operator);
    case "Fix": return "fix";
    case "Succ": return "succ";
    case "Pred": return "pred";
    case "IsZero": return "iszero";
    case "Not": return "not";
    case "Nil": return "nil";
    case "Cons": return "cons";
    case "IsNil": return "isnil";
    case "Head": return "head";
    case "Tail": return "tail";
    case "Fold": return "fold";
    case "Unfold": return "unfold";
    case "TypeAbs": return `Λ${term.typeParam}`;
    case "TypeApp": {
      const type = safeType(term.typeArg);
      return type ? `[${type}]` : "[ ]";
    }
    default: return safeType(term) ?? String(term.kind);
  }
}

export function lectureEdge(edge: Edge): Edge {
  const keepLabel = !!edge.sourceHandle && KEEP_EDGE_LABEL.test(edge.sourceHandle);
  return {
    ...edge,
    type: "straight",
    label: keepLabel ? edge.label : undefined,
    markerEnd: undefined,
    style: {...edge.style, stroke: "var(--foreground)", strokeWidth: 1.25},
  };
}

const DEF_SLOT = "def";

function boundBy(term: any, handle: string | null | undefined): string | undefined {
  switch (term?.kind) {
    case "Abs": return term.param;
    case "Let": return handle === "body" ? term.name : undefined;
    case "Case": return handle === "inl-term" ? term.inl?.variable : handle === "inr-term" ? term.inr?.variable : undefined;
    case "VariantCase": {
      const match = handle?.match(/^case-(\d+)$/);
      return match ? term.cases?.[Number(match[1])]?.variable : undefined;
    }
    default: return undefined;
  }
}

// Lecture trees draw `if c1 then t1 elseif c2 then t2 else t3` as `if c1 then t1 else (if c2 then t2 else t3)`:
// each elseif becomes a drawing-only nested if, chained through else. `nested` maps its slots back to the real if's.
export interface NestedIf {
  realId: string;
  slots: Record<string, string | undefined>;
}

export function nestElseIf(graph: AstFlowGraph): AstFlowGraph {
  const nodes: AstFlowNode[] = [];
  let edges = graph.edges;
  for (const node of graph.nodes) {
    const term = (node.data as any)?.term;
    const count = term?.kind === "IfCondition" ? (term.elif?.length ?? 0) : 0;
    if (count === 0) {
      nodes.push(node);
      continue;
    }
    const nestedId = (i: number) => `${node.id}::elseif-${i}`;
    nodes.push({...node, data: {...node.data, term: {...term, elif: undefined}}} as AstFlowNode);
    for (let i = 0; i < count; i += 1) {
      const nested: NestedIf = {realId: node.id, slots: {condition: `elif-${i}-condition`, then: `elif-${i}-then`, else: i === count - 1 ? "else" : undefined}};
      nodes.push({
        ...node,
        id: nestedId(i),
        selected: false,
        selectable: false,
        connectable: false,
        deletable: false,
        draggable: false,
        data: {term: {id: nestedId(i), kind: "IfCondition"}, nested},
      } as unknown as AstFlowNode);
    }
    edges = edges.map((edge) => {
      if (edge.source !== node.id) return edge;
      const elif = edge.sourceHandle?.match(/^elif-(\d+)-(condition|then)$/);
      if (elif) return {...edge, source: nestedId(Number(elif[1])), sourceHandle: elif[2]};
      if (edge.sourceHandle === "else") return {...edge, source: nestedId(count - 1)};
      return edge;
    });
    const chain = (source: string, target: string): Edge => ({id: `${target}:chain`, source, sourceHandle: "else", target, selectable: false, deletable: false});
    edges = [...edges, chain(node.id, nestedId(0)), ...Array.from({length: count - 1}, (_, i) => chain(nestedId(i), nestedId(i + 1)))];
  }
  return {nodes, edges};
}

export function isGlobalRef(node: AstFlowNode): boolean {
  return !!(node.data as any)?.globalRef;
}

// Only the main expression's term tree: no program node, declarations or type annotations.
// A free variable naming a global declaration unfolds into that declaration's term when its id is in `expanded`.
export function toLectureGraph(fullGraph: AstFlowGraph, expanded: ReadonlySet<string> = new Set()): AstFlowGraph {
  const graph = nestElseIf(fullGraph);
  const program = graph.nodes.find((node) => node.type === "program");
  const rootId = program
    ? graph.edges.find((edge) => edge.source === program.id && edge.sourceHandle === "term")?.target
    : graph.nodes.find((node) => !graph.edges.some((edge) => edge.target === node.id))?.id;
  if (!rootId) return {nodes: [], edges: []};

  const byId = new Map(graph.nodes.map((node) => [node.id, node]));
  const globals = new Map<string, string>();
  for (const decl of ((program?.data as any)?.term?.globals ?? []) as any[]) {
    if (decl.kind !== "FunDecl" && decl.kind !== "VarDecl") continue;
    const valueId = graph.edges.find((edge) => edge.source === decl.id && edge.sourceHandle === "value")?.target;
    if (valueId) globals.set(decl.name, valueId);
  }

  const nodes: AstFlowNode[] = [];
  const edges: Edge[] = [];
  const seen = new Set<string>();

  const walk = (id: string, prefix: string, bound: ReadonlySet<string>, unfolding: ReadonlySet<string>) => {
    const source = byId.get(id)!;
    const newId = prefix + id;
    seen.add(newId);
    const term = (source.data as any)?.term;
    const globalValue = term?.kind === "Var" && !bound.has(term.name) && !unfolding.has(term.name) ? globals.get(term.name) : undefined;
    const isExpanded = !!globalValue && expanded.has(newId);
    nodes.push({...source, id: newId, data: globalValue ? {...source.data, globalRef: true, expanded: isExpanded} : source.data} as AstFlowNode);

    for (const edge of graph.edges) {
      if (edge.source !== id || seen.has(prefix + edge.target)) continue;
      const target = byId.get(edge.target);
      if (!target || TYPE_FLOW_TYPES.has(target.type as string)) continue;
      const name = boundBy(term, edge.sourceHandle);
      edges.push(lectureEdge({...edge, id: prefix + edge.id, source: newId, target: prefix + edge.target}));
      walk(edge.target, prefix, name ? new Set([...bound, name]) : bound, unfolding);
    }

    if (isExpanded) {
      const childPrefix = `${newId}/`;
      edges.push({
        id: `${childPrefix}def`,
        source: newId,
        sourceHandle: DEF_SLOT,
        target: childPrefix + globalValue,
        type: "straight",
        style: {stroke: "var(--primary)", strokeWidth: 1.25, strokeDasharray: "4 3"},
      });
      walk(globalValue, childPrefix, new Set(), new Set([...unfolding, term.name]));
    }
  };

  walk(rootId, "", new Set(), new Set());
  return {nodes, edges};
}

const NON_TERM_FLOW_TYPES = new Set(["program", "funDecl", "varDecl", "typeAliasDecl", "typeConstructorDecl", "type", "kind"]);
// Type annotations stay hidden in the lecture view, so their slots aren't offered for editing either.
export const TYPE_SLOTS = new Set(["type", "paramType", "typeArg", "paramKind"]);

// The editor's graph shown lecture-style: the main expression and any loose term trees, laid out as a
// textbook tree. Declarations and types stay in the graph, only hidden; the Program node shows as a
// placeholder until a main expression is attached to it.
// Short names for a slot's placeholder; single-slot nodes just show "+".
const SLOT_NAMES: Record<string, string> = {
  condition: "cond", then: "then", else: "else", left: "func", right: "arg",
  leftOperand: "left", rightOperand: "right", body: "body", value: "value",
  variable: "of", "inl-term": "inl", "inr-term": "inr", first: "1st", second: "2nd",
  head: "head", tail: "tail",
};

function slotName(term: any, slot: string): string | undefined {
  const elif = slot.match(/^elif-\d+-(condition|then)$/);
  if (elif) return elif[1] === "condition" ? "elseif" : "then";
  const indexed = slot.match(/^(field|el|case)-(\d+)$/);
  if (indexed) {
    const i = Number(indexed[2]);
    if (indexed[1] === "el") return String(i + 1);
    return indexed[1] === "case" ? term.cases?.[i]?.label : (term.fields ?? term.variants)?.[i]?.label;
  }
  return SLOT_NAMES[slot];
}

// Term slots of a node that nothing is attached to yet, in slot order.
export function emptyTermSlots(nodeId: string, term: any, edges: Edge[]): string[] {
  const filled = new Set(edges.filter((edge) => edge.source === nodeId).map((edge) => edge.sourceHandle));
  return lectureSlots(term).filter((slot) => !TYPE_SLOTS.has(slot) && slot !== DEF_SLOT && !filled.has(slot));
}

export const SLOT_NODE_TYPE = "slot";
const SLOT_HEIGHT = 24;

// A clickable "+ then" box under a node for each child slot that is still empty.
function slotPlaceholders(graph: AstFlowGraph, visible: ReadonlySet<string>): {nodes: AstFlowNode[]; edges: Edge[]} {
  const nodes: AstFlowNode[] = [];
  const edges: Edge[] = [];
  for (const node of graph.nodes) {
    const term = (node.data as any)?.term;
    if (!visible.has(node.id) || !term) continue;
    const slots = emptyTermSlots(node.id, term, graph.edges);
    for (const slot of slots) {
      const name = lectureSlots(term).filter((s) => !TYPE_SLOTS.has(s)).length === 1 ? undefined : slotName(term, slot);
      const label = name ? `+ ${name}` : "+";
      const id = `slot:${node.id}:${slot}`;
      const nested = (node.data as any)?.nested as NestedIf | undefined;
      nodes.push({
        id,
        type: SLOT_NODE_TYPE,
        position: {x: 0, y: 0},
        data: {parentId: nested?.realId ?? node.id, slot: nested?.slots[slot] ?? slot, label},
        width: Math.max(28, label.length * 8 + 16),
        height: SLOT_HEIGHT,
        // Rebuilt every render: without `measured`, React Flow drops its handle positions and can't draw the edge to it.
        measured: {width: Math.max(28, label.length * 8 + 16), height: SLOT_HEIGHT},
        selectable: false,
        draggable: false,
        connectable: false,
        deletable: false,
      } as unknown as AstFlowNode);
      edges.push({
        id: `${id}:edge`,
        source: node.id,
        sourceHandle: slot,
        target: id,
        type: "straight",
        selectable: false,
        deletable: false,
        style: {stroke: "var(--color-sky-500)", strokeWidth: 1, strokeDasharray: "4 3", opacity: 0.7},
      });
    }
  }
  return {nodes, edges};
}

export function toEditableLectureView(fullGraph: AstFlowGraph, withSlots = false): AstFlowGraph {
  const graph = nestElseIf(fullGraph);
  const isTerm = (id: string) => {
    const node = graph.nodes.find((n) => n.id === id);
    return !!node && !NON_TERM_FLOW_TYPES.has(node.type as string);
  };
  const program = graph.nodes.find((node) => node.type === "program");
  const mainEdge = program && graph.edges.find((edge) => edge.source === program.id && edge.sourceHandle === "term");
  const hasParent = new Set(graph.edges.map((edge) => edge.target));
  const roots = [
    ...(mainEdge ? [mainEdge.target] : []),
    ...graph.nodes.filter((node) => isTerm(node.id) && !hasParent.has(node.id)).map((node) => node.id),
  ];
  const visible = new Set<string>();
  const queue = [...roots];
  while (queue.length > 0) {
    const id = queue.shift()!;
    if (visible.has(id)) continue;
    visible.add(id);
    for (const edge of graph.edges) {
      if (edge.source === id && !TYPE_SLOTS.has(edge.sourceHandle ?? "") && isTerm(edge.target)) queue.push(edge.target);
    }
  }
  if (program && !mainEdge) visible.add(program.id);

  const shownEdges = graph.edges.filter((edge) => visible.has(edge.source) && visible.has(edge.target) && !TYPE_SLOTS.has(edge.sourceHandle ?? ""));
  const shownEdgeIds = new Set(shownEdges.map((edge) => edge.id));
  const placeholders = withSlots ? slotPlaceholders(graph, visible) : {nodes: [], edges: []};
  const laidOut = layoutLectureTree(
    [...graph.nodes.filter((node) => visible.has(node.id)), ...placeholders.nodes],
    [...shownEdges.map(lectureEdge), ...placeholders.edges],
  );
  const positions = new Map(laidOut.nodes.map((node) => [node.id, node.position]));
  return {
    nodes: [
      ...graph.nodes.map((node) => ({...node, hidden: !visible.has(node.id), draggable: false, position: positions.get(node.id) ?? node.position})),
      ...placeholders.nodes.map((node) => ({...node, position: positions.get(node.id) ?? node.position})),
    ],
    edges: [
      ...graph.edges.map((edge) => {
        if (!shownEdgeIds.has(edge.id)) return {...edge, hidden: true};
        const shown = lectureEdge(edge);
        return edge.selected ? {...shown, style: {...shown.style, stroke: "var(--color-sky-500)", strokeWidth: 2.5}} : shown;
      }),
      ...placeholders.edges,
    ],
  };
}

const H_GAP = 28;
const V_GAP = 48;
const ROOT_GAP = 64;

function nodeSize(node: AstFlowNode): {width: number; height: number} {
  if ((node.type as string) === SLOT_NODE_TYPE) {
    const {width, height} = node as {width?: number; height?: number};
    if (width && height) return {width, height};
  }
  const measured = (node as any).measured as {width?: number; height?: number} | undefined;
  if (measured?.width && measured?.height) return {width: measured.width, height: measured.height};
  const label = lectureLabel((node.data as any)?.term);
  return {width: Math.max(28, label.length * 12 + 12), height: 32};
}

export interface TreeLayoutOptions {
  hGap?: number;
  vGap?: number;
  size?: (node: AstFlowNode) => {width: number; height: number};
  // Left-to-right order of a node's child slots.
  slotsOf?: (term: any) => string[];
}

// Classic textbook tree: children in slot order, each parent centred over its first and last child.
export function layoutLectureTree(nodes: AstFlowNode[], edges: Edge[], options: TreeLayoutOptions = {}): AstFlowGraph {
  const {hGap = H_GAP, vGap = V_GAP, size = nodeSize, slotsOf = lectureSlots} = options;
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const children = new Map<string, string[]>();
  const targets = new Set<string>();

  const sorted = edges
    .map((edge, index) => {
      const parent = byId.get(edge.source);
      const slots = slotsOf((parent?.data as any)?.term);
      const slot = edge.sourceHandle ? slots.indexOf(edge.sourceHandle) : -1;
      return {edge, rank: slot === -1 ? slots.length : slot, index};
    })
    .sort((a, b) => a.rank - b.rank || a.index - b.index);

  for (const {edge} of sorted) {
    if (!byId.has(edge.source) || !byId.has(edge.target) || targets.has(edge.target)) continue;
    targets.add(edge.target);
    children.set(edge.source, [...(children.get(edge.source) ?? []), edge.target]);
  }

  const sizes = new Map(nodes.map((node) => [node.id, size(node)]));
  const widths = new Map<string, number>();
  const visiting = new Set<string>();

  const measure = (id: string): number => {
    if (visiting.has(id)) return 0;
    visiting.add(id);
    const kids = children.get(id) ?? [];
    const kidsWidth = kids.reduce((sum, kid) => sum + measure(kid), 0) + Math.max(0, kids.length - 1) * hGap;
    const width = Math.max(sizes.get(id)!.width, kidsWidth);
    widths.set(id, width);
    return width;
  };

  const positions = new Map<string, {x: number; y: number}>();
  const place = (id: string, left: number, top: number): number => {
    const {width, height} = sizes.get(id)!;
    const subtree = widths.get(id) ?? width;
    const kids = (children.get(id) ?? []).filter((kid) => widths.has(kid) && !positions.has(kid));
    let center = left + subtree / 2;
    if (kids.length > 0) {
      const kidsWidth = kids.reduce((sum, kid) => sum + widths.get(kid)!, 0) + (kids.length - 1) * hGap;
      let cursor = left + (subtree - kidsWidth) / 2;
      const centers = kids.map((kid) => {
        const kidCenter = place(kid, cursor, top + height + vGap);
        cursor += widths.get(kid)! + hGap;
        return kidCenter;
      });
      center = (centers[0] + centers[centers.length - 1]) / 2;
    }
    positions.set(id, {x: center - width / 2, y: top});
    return center;
  };

  const roots = nodes.filter((node) => !targets.has(node.id));
  let left = 0;
  for (const root of roots) {
    measure(root.id);
    place(root.id, left, 0);
    left += widths.get(root.id)! + ROOT_GAP;
  }

  return {
    nodes: nodes.map((node) => ({...node, position: positions.get(node.id) ?? node.position})),
    edges,
  };
}
