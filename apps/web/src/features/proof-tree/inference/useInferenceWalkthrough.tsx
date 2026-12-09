import {useMemo, useState, type ReactNode} from "react";
import {useTranslation} from "react-i18next";
import type {SourcePosition, TexTree, UnificationRun} from "@vladyslav005/tt-core";
import {buildWalkSteps, nodeModes, phaseStart, type WalkPhase} from "@/features/proof-tree/inference/walkthrough.ts";
import {OperationLabel, Tex} from "@/features/proof-tree/inference/UnificationPanel.tsx";
import {TexMapper} from "@vladyslav005/tt-core";
import type {WalkControl} from "@/features/proof-tree/components/ProofTreeCanvas.tsx";

// The constraint-set recipe of a CT judgement, e.g. C₃ = C₁ ∪ C₂ ∪ {α = β → γ}.
function constraintRecipe(node: TexTree): string {
  const ref = [...(node.judgementSegments ?? [])].reverse().find((segment) => segment.kind === "ref");
  const entry = ref?.kind === "ref" && ref.key.startsWith("C") ? node.registry?.[ref.key] : undefined;
  return entry ? entry.recipeTex ?? entry.fullTex : "C = \\emptyset";
}

export interface InferenceWalkthrough {
  phase: WalkPhase;
  // Shown in the canvas: the raw derivation, or the solved one once the type is read off.
  tree: TexTree;
  control: WalkControl;
  panelPosition?: {run: number; row: number} | "result";
  highlightedNodeIds?: ReadonlySet<string>;
  editorPos?: SourcePosition;
  goToPhase: (phase: WalkPhase) => void;
  hasPhase: (phase: WalkPhase) => boolean;
}

export function useInferenceWalkthrough(
  rawTree: TexTree | null,
  solvedTree: TexTree | null,
  runs: UnificationRun[],
): InferenceWalkthrough | null {
  const {t} = useTranslation();
  const steps = useMemo(() => (rawTree ? buildWalkSteps(rawTree, runs) : []), [rawTree, runs]);
  const [index, setIndex] = useState(0);
  const [stepsForIndex, setStepsForIndex] = useState(steps);
  if (stepsForIndex !== steps) {
    setStepsForIndex(steps);
    setIndex(0);
  }
  const clamped = Math.min(index, steps.length - 1);
  const modes = useMemo(() => nodeModes(steps, clamped), [steps, clamped]);

  if (!rawTree || steps.length === 0) return null;
  const step = steps[clamped];

  let caption: ReactNode;
  let editorPos: SourcePosition | undefined;
  let highlightedNodeIds: ReadonlySet<string> | undefined;
  let panelPosition: InferenceWalkthrough["panelPosition"];

  if (step.phase === "tree") {
    editorPos = step.node.pos;
    highlightedNodeIds = step.node.id ? new Set([step.node.id]) : undefined;
    caption = step.kind === "skeleton"
      ? t("proofTree.walk.caption.skeleton", {rule: step.node.rule})
      : (
        <span className="inline-flex flex-wrap items-baseline justify-center gap-x-1 gap-y-0.5">
          <span>{t("proofTree.walk.caption.annotate", {rule: step.node.rule})}</span>
          {constraintRecipe(step.node).split(" \\cup ").map((part, i) => <Tex key={i}>{i === 0 ? part : `\\cup ${part}`}</Tex>)}
        </span>
      );
  } else if (step.phase === "unify") {
    const row = runs[step.run].rows[step.row];
    editorPos = row.operation.kind === "done" ? undefined : row.operation.equation.pos;
    panelPosition = {run: step.run, row: step.row};
    caption = <OperationLabel operation={row.operation}/>;
  } else {
    const program = runs.find((run) => run.scope.kind === "program");
    panelPosition = "result";
    caption = program?.resultType
      ? <span>{t("proofTree.walk.mostGeneralType")}: <Tex>{`${TexMapper.typeToTex(program.resultType)}`}</Tex></span>
      : undefined;
  }

  return {
    phase: step.phase,
    tree: step.phase === "result" && solvedTree ? solvedTree : rawTree,
    control: {
      index: clamped,
      total: steps.length,
      onPrev: () => setIndex(Math.max(0, clamped - 1)),
      onNext: () => setIndex(Math.min(steps.length - 1, clamped + 1)),
      onReset: () => setIndex(0),
      caption,
      modeOf: (node) => modes.get(node),
    },
    panelPosition,
    highlightedNodeIds,
    editorPos,
    goToPhase: (phase) => {
      const start = phaseStart(steps, phase);
      if (start >= 0) setIndex(start);
    },
    hasPhase: (phase) => phaseStart(steps, phase) >= 0,
  };
}
