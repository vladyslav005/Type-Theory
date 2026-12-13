import {useCallback, useMemo, useState} from "react";
import {useTranslation} from "react-i18next";
import {TexMapper, typeToString, type Type} from "@vladyslav005/tt-core";
import {infer} from "@/features/docs/labs/components/inferCheck.ts";
import {Button} from "@/shared/components/ui/button.tsx";
import {ConfirmButton} from "@/shared/components/ConfirmButton.tsx";
import {LabEditor} from "@/features/docs/labs/components/LabEditor.tsx";
import {Feedback, Row, SolveArea, TaskActions} from "@/features/docs/labs/components/taskUi.tsx";
import type {Verdict} from "@/features/docs/labs/components/taskStyles.ts";
import {ProofTreeCanvas} from "@/features/proof-tree/components/ProofTreeCanvas.tsx";
import {PanZoomCanvas} from "@/features/proof-tree/components/PanZoomCanvas.tsx";
import {ManualNodeView} from "@/features/proof-tree/manual/ManualNodeView.tsx";
import {ManualActionsContext, type ManualActions} from "@/features/proof-tree/manual/manualActions.ts";
import {checkManualTree, manualNodeRules, type ManualResults} from "@/features/proof-tree/manual/manualCheck.ts";
import {failingDefinitions} from "@/features/proof-tree/manual/definitionUses.ts";
import {contextToText, countManualNodes, createManualNode, createManualPremise, findManualNode, removeManualNode, type ManualNode} from "@/shared/ui-state/manualProof.ts";
import {definitionName, parseDefinitions, setBareTypeVariables, termKey} from "@/shared/lib/manualParse.ts";
import {JUDGEMENT_LANGUAGE_ID, setJudgementNames} from "@/features/editor/hooks/judgementLanguage.ts";
import {FullscreenArea} from "@/shared/components/FullscreenArea.tsx";
import {useTaskId, useTrackedVerdict} from "@/shared/activity/taskTracking.ts";
import {useSavedState} from "@/shared/activity/savedWork.ts";
import {GuideDialog} from "@/shared/components/GuideDialog.tsx";

const GUIDE_STEPS = ["root", "variables", "constraints", "premises", "variable", "noType", "check"];
const RULES = ["CT-Var", "CT-AbsInf", "CT-Abs", "CT-App", "CT-Lit", "CT-If"];
const LET_RULES = [...RULES, "CT-Let", "CT-VarLet"];
const mapper = new TexMapper();

// Without the outer parentheses typeToString puts around a whole arrow type.
function showType(type: Type): string {
  const text = typeToString(type).replace(/->/g, "→");
  if (!text.startsWith("(") || !text.endsWith(")")) return text;
  let depth = 0;
  for (let i = 0; i < text.length - 1; i += 1) {
    depth += text[i] === "(" ? 1 : text[i] === ")" ? -1 : 0;
    if (depth === 0) return text;
  }
  return text.slice(1, -1);
}

interface ManualWork {
  tree: ManualNode;
  definitions: string;
}

function editTree(work: ManualWork, edit: (tree: ManualNode) => void): ManualWork {
  const tree = structuredClone(work.tree);
  edit(tree);
  return {...work, tree};
}

function InferRow({id, index, source, context, letPolymorphism}: {id?: string; index: number; source: string; context?: string; letPolymorphism: boolean}) {
  const {t} = useTranslation();
  const taskId = useTaskId(id, source);
  const answer = useMemo(() => infer(source, context, letPolymorphism), [source, context, letPolymorphism]);
  const key = answer.raw;
  const initialWork = (): ManualWork => ({
    tree: {...createManualNode("judgement", key ? termKey(key.term) : source), gamma: context ? "Γ_1" : "∅"},
    definitions: context && key ? `Γ_1 = ${contextToText(key.gamma, true)}` : "",
  });
  const [work, setWork] = useSavedState<ManualWork>(taskId && `${taskId}#manual`, initialWork);
  const [results, setResults] = useState<ManualResults>({});
  const [verdict, setVerdict] = useTrackedVerdict<Verdict>(taskId);
  const definitions = useMemo(() => {
    setBareTypeVariables(true);
    return parseDefinitions(work.definitions);
  }, [work.definitions]);
  const failing = failingDefinitions(work.definitions, work.tree, results);
  const definitionMarkers = [
    ...definitions.errors.map((e) => ({line: e.line, severity: "error" as const, message: e.message})),
    ...failing.map((f) => ({line: f.line, severity: "warning" as const, message: t("manualBuilder.definitionAllUsesWrong", {line: f.line, name: f.name})})),
  ];
  // Completions are shared by every judgement editor, so a focused task offers its own names.
  const offerNames = () => {
    setBareTypeVariables(true);
    setJudgementNames([
      ...[...definitions.definitions.contexts.keys()].map((k) => definitionName("Γ", k)),
      ...[...definitions.definitions.constraints.keys()].map((k) => definitionName("C", k)),
      ...(key ? termKey(key.term).match(/[A-Za-z_]\w*/g) ?? [] : []),
    ], {baseTypes: ["Nat", "Bool"], schemes: letPolymorphism});
  };

  const changed = useCallback((nodeId?: string) => {
    setVerdict(undefined);
    setResults((current) => {
      if (!nodeId) return {};
      const next = {...current};
      delete next[nodeId];
      return next;
    });
  }, [setVerdict]);

  const actions = useMemo<ManualActions>(() => ({
    ruleSuggestions: letPolymorphism ? LET_RULES : RULES,
    setField: (nodeId, field, value) => {
      setWork((current) => editTree(current, (tree) => {
        const node = findManualNode(tree, nodeId);
        if (node) node[field] = value;
      }));
      changed(nodeId);
    },
    setConstraintsShown: (nodeId, shown) => {
      setWork((current) => editTree(current, (tree) => {
        const node = findManualNode(tree, nodeId);
        if (node) node.constraintsShown = shown;
      }));
      changed(nodeId);
    },
    addPremise: (parentId, kind) => {
      setWork((current) => editTree(current, (tree) => {
        const parent = findManualNode(tree, parentId);
        parent?.premises.push(createManualPremise(parent, kind));
      }));
      changed(parentId);
    },
    removePremise: (nodeId) => {
      setWork((current) => editTree(current, (tree) => removeManualNode(tree, nodeId)));
      changed();
    },
  }), [setWork, changed, letPolymorphism]);

  const check = () => {
    if (!key) return;
    const checked = checkManualTree(work.tree, key, true, definitions.definitions);
    setResults(checked);
    const wrong = Object.values(checked).filter((result) => Object.values(result).some((value) => value === "invalid")).length;
    const complete = countManualNodes(work.tree) === manualNodeRules(work.tree, key).expected;
    if (wrong > 0) return setVerdict({ok: false, kind: "wrongNode", text: t("typingLab.manualWrong", {count: wrong})});
    if (!complete) return setVerdict({ok: false, kind: "treeIncomplete", text: t("typingLab.manualIncomplete")});
    if (!answer.type) return setVerdict({ok: false, kind: "noTypeTree", text: t("inferLab.treeNoType")});
    setVerdict({ok: true, text: t("inferLab.treeDone", {type: showType(answer.type)})});
  };

  const claimNoType = () => setVerdict(answer.type
    ? {ok: false, kind: "claimedNoType", text: t("labWidgets.tryAgain")}
    : {ok: true, text: t("inferLab.noTypeCorrect")});

  const reset = () => {
    setWork(initialWork());
    setResults({});
    setVerdict(undefined);
  };

  // Like the editor: the unsolved tree when the constraints have a solution, else the tree carrying the error.
  const texTree = useMemo(() => {
    const shown = answer.type ? answer.raw : answer.tree;
    if (!shown) return undefined;
    mapper.setTypeAliases({});
    mapper.setNblRuleNames(false);
    return mapper.visit(shown);
  }, [answer]);

  const solution = (
    <div className="space-y-2">
      <p>{answer.type ? t("inferLab.solutionType", {type: showType(answer.type)}) : t("inferLab.solutionNoType", {detail: answer.error ?? ""})}</p>
      {texTree && (
        <div className="flex h-80 w-full flex-col overflow-hidden rounded-md bg-background">
          <ProofTreeCanvas texTree={texTree} treeKey={`infer-${source}`} exportFilename="type-inference.tex"/>
        </div>
      )}
    </div>
  );

  return (
    <Row taskId={taskId} index={index} source={source} solution={solution}>
      <SolveArea taskId={taskId} done={t("labWidgets.doneWhen.infer")}>
        {!key ? (
          <p className="text-xs text-destructive">{t("labWidgets.cannotRead", {detail: answer.error ?? ""})}</p>
        ) : (
          <FullscreenArea title={source}>
            {({full, button}) => (
            <>
            <div className="flex shrink-0 items-start gap-2">
              <p className="flex-1 text-xs text-muted-foreground">{t("inferLab.manualHint")}</p>
              {button}
            </div>
            <div className="shrink-0 space-y-1">
              <p className="text-xs text-muted-foreground">{t("manualBuilder.definitions")}</p>
              <LabEditor
                language={JUDGEMENT_LANGUAGE_ID}
                suggestWhileTyping
                value={work.definitions}
                onChange={(next) => { setWork((current) => ({...current, definitions: next})); changed(); }}
                markers={definitionMarkers}
                placeholder="Γ_2 = {x : α}   C_1 = {α = Nat → β}"
                className="w-full bg-background"
              />
              {definitions.errors.map((error, i) => (
                <p key={i} className="text-[11px] text-destructive">{t("manualBuilder.definitionError", {line: error.line, message: error.message})}</p>
              ))}
              {failing.map((f) => (
                <p key={`fail-${f.line}`} className="text-[11px] text-amber-700 dark:text-amber-400">{t("manualBuilder.definitionAllUsesWrong", {line: f.line, name: f.name})}</p>
              ))}
            </div>
            <ManualActionsContext.Provider value={actions}>
              <div className="contents" onFocusCapture={offerNames}>
              <PanZoomCanvas className={full ? "min-h-0 flex-1" : "h-96"} compact>
                <ManualNodeView node={work.tree} results={results} usesConstraints/>
              </PanZoomCanvas>
              </div>
            </ManualActionsContext.Provider>
            <TaskActions guide={<GuideDialog i18nPrefix="labGuides.infer" steps={GUIDE_STEPS}/>}>
              <Button size="sm" variant="outline" onClick={claimNoType}>{t("inferLab.noType")}</Button>
              <ConfirmButton size="sm" variant="ghost" onConfirm={reset}>{t("lectureWidgets.reset")}</ConfirmButton>
              <Button size="sm" onClick={check}>{t("labWidgets.check")}</Button>
            </TaskActions>
            {full && <Feedback verdict={verdict}/>}
            </>
            )}
          </FullscreenArea>
        )}
      </SolveArea>
      <Feedback verdict={verdict}/>
    </Row>
  );
}

// Build the constraint-typing derivation of each term; "Has no type" when its constraints can't be solved.
export function InferTask({id, terms, context, letPolymorphism = false}: {id?: string; terms: string[]; context?: string; letPolymorphism?: boolean}) {
  return (
    <ol className="list-none space-y-3 print:hidden">
      {terms.map((source, index) => (
        <InferRow key={source} id={id} index={index} source={source} context={context} letPolymorphism={letPolymorphism}/>
      ))}
    </ol>
  );
}
