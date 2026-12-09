import type {TexTree, UnificationRun} from "@vladyslav005/tt-core";

export type WalkPhase = "tree" | "unify" | "result";
export type NodeMode = "hidden" | "term" | "full";

export type WalkStep =
  | {phase: "tree"; kind: "skeleton" | "annotate"; node: TexTree}
  | {phase: "unify"; run: number; row: number}
  | {phase: "result"};

// A collapsed CT-Def shows its collapsed premises, so its hidden derivation gets no steps of its own.
function displayedChildren(node: TexTree): TexTree[] {
  return (node.collapsedChildren ?? node.children ?? []);
}

function judgementNodes(node: TexTree, order: "pre" | "post", out: TexTree[] = []): TexTree[] {
  const own = node.skeletonSegments !== undefined;
  if (own && order === "pre") out.push(node);
  displayedChildren(node).forEach((child) => judgementNodes(child, order, out));
  if (own && order === "post") out.push(node);
  return out;
}

// On paper: draw the tree top-down (terms only), annotate it bottom-up (Γ ⊢ t : S | C), run each unify(C), read off the type.
export function buildWalkSteps(rawTree: TexTree, runs: UnificationRun[]): WalkStep[] {
  const steps: WalkStep[] = [
    ...judgementNodes(rawTree, "pre").map((node) => ({phase: "tree" as const, kind: "skeleton" as const, node})),
    ...judgementNodes(rawTree, "post").map((node) => ({phase: "tree" as const, kind: "annotate" as const, node})),
  ];
  runs.forEach((run, runIndex) => run.rows.forEach((_, row) => steps.push({phase: "unify", run: runIndex, row})));
  const program = runs.find((run) => run.scope.kind === "program");
  if (program?.success) steps.push({phase: "result"});
  return steps;
}

export function nodeModes(steps: WalkStep[], index: number): Map<TexTree, NodeMode> {
  const modes = new Map<TexTree, NodeMode>();
  steps.forEach((step, i) => {
    if (step.phase !== "tree") return;
    if (!modes.has(step.node)) modes.set(step.node, "hidden");
    if (i <= index) modes.set(step.node, step.kind === "annotate" ? "full" : "term");
  });
  return modes;
}

export function phaseStart(steps: WalkStep[], phase: WalkPhase): number {
  return steps.findIndex((step) => step.phase === phase);
}
