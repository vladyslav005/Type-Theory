import {createContext, useContext, type ReactNode} from "react";
import type {TexTree} from "@vladyslav005/tt-core";
import type {NodeMode} from "@/features/proof-tree/inference/walkthrough.ts";

interface StepBuildValue {
  enabled: boolean;
  isRevealed: (node: TexTree) => boolean;
  // Inference walkthrough: how far each judgement is filled in; nodes without an entry follow their parent.
  modeOf?: (node: TexTree) => NodeMode | undefined;
}

const StepBuildContext = createContext<StepBuildValue | null>(null);

const DISABLED: StepBuildValue = {enabled: false, isRevealed: () => true};

export function StepBuildProvider({value, children}: {value: StepBuildValue; children: ReactNode}) {
  return (
    <StepBuildContext.Provider value={value}>
      {children}
    </StepBuildContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useStepBuild(): StepBuildValue {
  return useContext(StepBuildContext) ?? DISABLED;
}
