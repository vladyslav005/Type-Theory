import {useTranslation} from "react-i18next";
import {useViewTime} from "@/shared/activity/activityClock.ts";
import {cn, safeJsonStringify} from "@/shared/lib/utils.ts";
import {useAppSelector} from "@/shared/hooks/reduxHooks.ts";
import {useProofHooks} from "@/shared/hooks/processProofHooks.ts";
import {motion} from "framer-motion";
import {fadeInUp} from "@/features/error-output/components/ErrorOutput.tsx";
import {Card, CardContent, CardHeader} from "@/shared/components/ui/card.tsx";
import {Maximize2, Minimize2, ListTree, Info} from "lucide-react";
import {EmptyState} from "@/shared/components/EmptyState.tsx";
import {astToText, isPlainStlcProof, NBL_SYNTAX_RULES, syntaxDerivation, UNTYPED_SYNTAX_RULES} from "@vladyslav005/tt-core";
import {ProofTreeCanvas} from "@/features/proof-tree/components/ProofTreeCanvas.tsx";
import {ProofTreeLimitSettings} from "@/features/proof-tree/components/ProofTreeLimitSettings.tsx";
import {Button} from "@/shared/components/ui/button.tsx";
import {useEffect, useMemo, useRef, useState} from "react";
import type {RefObject} from "react";
import {useFullscreen} from "@/shared/hooks/useFullscreen";
import {Tabs, TabsList, TabsTrigger} from "@/shared/components/ui/tabs.tsx";
import {Tip} from "@/shared/components/Tip.tsx";
import {Tooltip, TooltipContent, TooltipProvider, TooltipTrigger} from "@/shared/components/ui/tooltip.tsx";
import {countProofErrors} from "@/shared/ui-state/studentProof.ts";
import {ProofTreeBuilder} from "@/features/proof-tree/components/proof-tree-builder/ProofTreeBuilder.tsx";
import {SyntaxDerivationBuilder} from "@/features/proof-tree/components/syntax-builder/SyntaxDerivationBuilder.tsx";
import {goalFromTexTree} from "@/features/proof-tree/components/syntax-builder/syntaxGoal.ts";
import {UnificationPanel} from "@/features/proof-tree/inference/UnificationPanel.tsx";
import {useInferenceWalkthrough} from "@/features/proof-tree/inference/useInferenceWalkthrough.tsx";
import {Switch} from "@/shared/components/ui/switch.tsx";
import {Label} from "@/shared/components/ui/label.tsx";
import {env} from "@/shared/lib/env.ts";
import type {TextEditorHandle} from "@/features/editor/components/TextEditor.tsx";
import type {SourcePosition} from "@vladyslav005/tt-core";
import {runBusy, useBusy} from "@/shared/lib/busy.ts";
import {BusyOverlay} from "@/shared/components/BusyOverlay.tsx";


interface ProofTreeVisualisationProps {
  className?: string;
  editorRef?: RefObject<TextEditorHandle | null>;
}

type ProofTreeTab = "automatic" | "logic" | "build-check";

export function ProofTreeVisualisation({
                                         className,
                                         editorRef,
                                       }: ProofTreeVisualisationProps) {
  const {t} = useTranslation();
  const proof = useAppSelector((state) => state.term.proof);
  const enabledTheories = useAppSelector((state) => state.term.enabledTheories);
  const curryHoward = useAppSelector((state) => state.term.curryHoward);
  const ast = useAppSelector((state) => state.term.ast);
  const unificationRuns = useAppSelector((state) => state.term.unificationRuns);
  const rawProof = useAppSelector((state) => state.term.rawProof);
  const {toTexTree, toLogicTree} = useProofHooks()
  const containerRef = useRef<HTMLDivElement>(null);
  const {isFullscreen, isPseudoFullscreen, toggle} = useFullscreen(containerRef);
  // Not Radix's <TabsContent> — mounting TransformWrapper inside it hung the tab.
  const [activeTab, setActiveTab] = useState<ProofTreeTab>("build-check");
  const [builderToolbar, setBuilderToolbar] = useState<HTMLDivElement | null>(null);
  const building = useAppSelector((state) => state.term.building);
  const busy = useBusy("proofTree");
  useViewTime(`proofTree:${activeTab}`);
  const [stepByStep, setStepByStep] = useState(false);
  const [highlightOnHover, setHighlightOnHover] = useState(true);
  const [showWalkthrough, setShowWalkthrough] = useState(false);
  const inferenceOn = enabledTheories.letPolymorphism || enabledTheories.typeInference;

  const handleNodeHover = highlightOnHover
    ? (pos: SourcePosition | null) => editorRef?.current?.highlightRange?.(pos)
    : undefined;

  // Clear any lingering highlight when leaving the automatic tab, the switch is off,
  // or this panel unmounts — otherwise a stale highlight sticks in the text editor.
  useEffect(() => {
    const editor = editorRef?.current;
    return () => editor?.highlightRange?.(null);
  }, [activeTab, editorRef]);

  // Untyped lambda calculus has no type derivation to visualize — always show the
  // placeholder here, even if `check()` produced a (typeless) proof or an error.
  const noTypes = enabledTheories.untyped || enabledTheories.nbl;
  const hasProof = !noTypes && proof !== null && proof !== undefined;
  const syntaxTree = noTypes && ast?.term ? syntaxDerivation(ast.term, enabledTheories.nbl ? "nbl" : "untyped", ast.globals) : null;
  const logicAvailable = !hasProof || isPlainStlcProof(proof);
  const showLogicTab = curryHoward && logicAvailable;
  const effectiveTab: ProofTreeTab =
    (activeTab === "logic" && !showLogicTab)
      ? "automatic"
      : activeTab;

  // a failed solve keeps the final tree, since only it carries the error
  const showUnresolved = inferenceOn && !!rawProof && !!proof && countProofErrors(proof) === 0;
  const solvedTexTree = useMemo(() => (proof ? toTexTree(proof) : null), [proof, toTexTree]);
  const rawTexTree = useMemo(() => (inferenceOn && rawProof ? toTexTree(rawProof) : null), [inferenceOn, rawProof, toTexTree]);
  const walkthrough = useInferenceWalkthrough(hasProof ? rawTexTree : null, solvedTexTree, unificationRuns);
  const isWalking = showWalkthrough && walkthrough !== null && effectiveTab === "automatic";
  const texTree = isWalking ? walkthrough.tree : showUnresolved ? rawTexTree : solvedTexTree;
  const logicTree = proof && showLogicTab ? toLogicTree(proof) : null;

  const walkEditorPos = isWalking ? walkthrough.editorPos : undefined;
  useEffect(() => {
    if (!walkEditorPos) return;
    const editor = editorRef?.current;
    editor?.highlightRange?.(walkEditorPos);
    return () => editor?.highlightRange?.(null);
  }, [walkEditorPos, editorRef]);

  return (
    <motion.div
      ref={containerRef}
      className={cn(
        className,
        "h-full",
        isPseudoFullscreen && "fixed inset-0 z-50 m-0 h-[100dvh] w-[100dvw] overflow-auto bg-background",
      )}
      initial="initial"
      animate="animate"
      variants={fadeInUp}
    >
      <Card className="shadow-lg hover:shadow-xl transition-shadow duration-300 h-full flex flex-col">
        <CardHeader>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex flex-wrap items-center gap-3 min-w-0 flex-1">
              <Tabs value={effectiveTab} onValueChange={(v) => runBusy("proofTree", () => setActiveTab(v as ProofTreeTab))}>
                <TabsList className="h-auto flex-wrap justify-start gap-1 p-1">
                  <Tip label={t("proofTree.tabBuildCheckTip")}><TabsTrigger value="build-check" data-tour="proof-tab-practice">{t("proofTree.tabBuildCheck")}</TabsTrigger></Tip>
                  <Tip label={t(noTypes ? "proofTree.tabSyntaxTip" : "proofTree.tabAutomaticTip")}><TabsTrigger value="automatic" data-tour="proof-tab-automatic">{t(noTypes ? "proofTree.tabSyntax" : "proofTree.tabAutomatic")}</TabsTrigger></Tip>
                  {curryHoward && (logicAvailable ? (
                    <Tip label={t("proofTree.tabLogicTip")}><TabsTrigger value="logic" data-tour="proof-tab-logic">{t("proofTree.tabLogic")}</TabsTrigger></Tip>
                  ) : (
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span className="inline-flex">
                            <TabsTrigger value="logic" disabled>{t("proofTree.tabLogicShort")}</TabsTrigger>
                          </span>
                        </TooltipTrigger>
                        <TooltipContent side="bottom">{t("proofTree.logicUnavailableNonStlc")}</TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  ))}
                </TabsList>
              </Tabs>

              {effectiveTab === "automatic" && walkthrough && (
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <div className="flex items-center gap-2">
                        <Switch
                          id="show-inference-walkthrough"
                          data-tour="proof-inference-steps"
                          checked={showWalkthrough}
                          onCheckedChange={(checked) => {
                            setShowWalkthrough(checked);
                            if (checked) setStepByStep(false);
                          }}
                        />
                        <Label htmlFor="show-inference-walkthrough" className="text-sm text-muted-foreground whitespace-nowrap">
                          {t("proofTree.walk.toggle")}
                        </Label>
                      </div>
                    </TooltipTrigger>
                    <TooltipContent side="bottom" className="max-w-64">{t("proofTree.walk.toggleTooltip")}</TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              )}

              {isWalking && (
                <div className="flex items-center gap-1" data-tour="proof-walk-phases">
                  {(["tree", "unify", "result"] as const).map((phase, i) => (
                    <Button
                      key={phase}
                      size="sm"
                      variant={walkthrough.phase === phase ? "secondary" : "ghost"}
                      disabled={!walkthrough.hasPhase(phase)}
                      onClick={() => walkthrough.goToPhase(phase)}
                      className="h-7 px-2 text-xs"
                    >
                      {i + 1}. {t(`proofTree.walk.phase.${phase}`)}
                    </Button>
                  ))}
                </div>
              )}

              {effectiveTab === "automatic" && (hasProof || syntaxTree) && !isWalking && (
                <div className="flex items-center gap-2">
                  <Switch id="step-by-step" data-tour="proof-step-by-step" checked={stepByStep} onCheckedChange={setStepByStep}/>
                  <Label htmlFor="step-by-step" className="text-sm text-muted-foreground whitespace-nowrap">
                    {t("proofTree.stepByStep")}
                  </Label>
                </div>
              )}

              {((effectiveTab === "automatic" && hasProof) || syntaxTree) && (
                <div className="flex items-center gap-2">
                  <Switch
                    id="highlight-on-hover"
                    checked={highlightOnHover}
                    onCheckedChange={(checked) => {
                      setHighlightOnHover(checked);
                      if (!checked) editorRef?.current?.highlightRange?.(null);
                    }}
                  />
                  <Label htmlFor="highlight-on-hover" className="text-sm text-muted-foreground whitespace-nowrap">
                    {t("proofTree.highlightInEditor")}
                  </Label>
                </div>
              )}
            </div>

            <div ref={setBuilderToolbar} className={cn("flex items-center shrink-0", effectiveTab !== "build-check" && "hidden")}/>

            <ProofTreeLimitSettings/>

            <Button
              size="icon"
              variant="ghost"
              onClick={toggle}
              className="shrink-0"
              title={isFullscreen ? t("fullscreen.exit") : t("fullscreen.enter")}
            >
              {isFullscreen ? <Minimize2 className="h-5 w-5" /> : <Maximize2 className="h-5 w-5" />}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="relative flex-1 overflow-hidden flex flex-col p-0">
          {(building || busy) && <BusyOverlay label={t(building ? "proofTree.building" : "busy.loading")}/>}
          <div className="flex-1 min-h-0 overflow-hidden">
          {effectiveTab === "build-check" && noTypes ? (
            syntaxTree ? (
              <SyntaxDerivationBuilder
                key={ast?.term?.id ?? "none"}
                goal={goalFromTexTree(syntaxTree)}
                term={ast?.term ? astToText({kind: "Program", id: "syntax-term", globals: [], term: ast.term}).replace(/;\s*$/, "") : ""}
                rules={enabledTheories.nbl ? NBL_SYNTAX_RULES : UNTYPED_SYNTAX_RULES}
                onNodeHover={handleNodeHover}
                toolbarTarget={builderToolbar}
              />
            ) : (
              <div className="h-full p-6">
                <EmptyState icon={ListTree} message={t(enabledTheories.nbl ? "proofTree.emptyNbl" : "proofTree.emptyUntyped")} />
              </div>
            )
          ) : effectiveTab === "build-check" ? (
            <div className="h-full overflow-auto">
              <ProofTreeBuilder toolbarTarget={builderToolbar}/>
            </div>
          ) : noTypes && syntaxTree ? (
            <div className="w-full h-full flex flex-col">
              <p className="mx-3 mt-2 mb-1.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <Info className="h-3 w-3 shrink-0"/>
                {t(enabledTheories.nbl ? "proofTree.syntaxNoteNbl" : "proofTree.syntaxNoteUntyped")}
              </p>
              <ProofTreeCanvas
                texTree={syntaxTree}
                treeKey={`syntax-${ast?.term?.id ?? "none"}`}
                exportFilename="syntax-tree.tex"
                stepByStep={stepByStep}
                onNodeHover={handleNodeHover}
              />
            </div>
          ) : !hasProof ? (
            <div className="h-full p-6">
              <EmptyState icon={ListTree} message={t(enabledTheories.nbl ? "proofTree.emptyNbl" : enabledTheories.untyped ? "proofTree.emptyUntyped" : "proofTree.empty")} />
            </div>
          ) : effectiveTab === "logic" ? (
            logicTree ? (
              <div className="w-full h-full flex flex-col">
                <ProofTreeCanvas texTree={logicTree} treeKey={`logic-${proof?.id ?? "none"}`} exportFilename="logic-tree.tex"/>
                {env.VITE_SHOW_DEBUG_DATA && (
                  <details className="group mx-6 mb-6 mt-4">
                    <summary className="cursor-pointer text-sm font-medium text-muted-foreground hover:text-foreground transition-colors p-3 rounded-lg hover:bg-muted/50">
                      <span className="inline-flex items-center gap-2">
                        View Raw Logic Tree Data (DEBUG)
                      </span>
                    </summary>
                    <div className="mt-3 p-4 rounded-xl bg-muted/50 border">
                      <pre className="text-xs overflow-x-auto text-foreground/80">
                        {safeJsonStringify(logicTree, 2)}
                      </pre>
                    </div>
                  </details>
                )}
              </div>
            ) : (
              <div className="h-full p-6">
                <EmptyState icon={Info} message={t("proofTree.logicEmpty")} />
              </div>
            )
          ) : (
            <div className="w-full h-full flex flex-col">
              <div className="flex-1 min-h-0 flex">
                <div className="flex-1 min-w-0 flex flex-col">
                  {texTree && (
                    <ProofTreeCanvas
                      texTree={texTree}
                      treeKey={proof?.id ?? "none"}
                      stepByStep={!isWalking && stepByStep}
                      exportFilename="proof-tree.tex"
                      onNodeHover={handleNodeHover}
                      highlightedNodeIds={isWalking ? walkthrough.highlightedNodeIds : undefined}
                      walkControl={isWalking ? walkthrough.control : undefined}
                    />
                  )}
                </div>
                {isWalking && walkthrough.panelPosition !== undefined && (
                  <UnificationPanel runs={unificationRuns} position={walkthrough.panelPosition}/>
                )}
              </div>
              {env.VITE_SHOW_DEBUG_DATA && (
                <details className="group mx-6 mb-6 mt-4">
                  <summary className="cursor-pointer text-sm font-medium text-muted-foreground hover:text-foreground transition-colors p-3 rounded-lg hover:bg-muted/50">
                    <span className="inline-flex items-center gap-2">
                      View Raw Proof Data (DEBUG)
                    </span>
                  </summary>
                  <div className="mt-3 p-4 rounded-xl bg-muted/50 border">
                    <pre className="text-xs overflow-x-auto text-foreground/80">
                      {safeJsonStringify(proof, 2)}
                    </pre>
                  </div>
                </details>
              )}
            </div>
          )}
          </div>
        </CardContent>
      </Card>

    </motion.div>

  )
}
