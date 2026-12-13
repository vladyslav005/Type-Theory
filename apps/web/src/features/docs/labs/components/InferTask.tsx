import {useMemo} from "react";
import {useTranslation} from "react-i18next";
import {TexMapper, typeToString, type Type} from "@vladyslav005/tt-core";
import {infer, matches, readType} from "@/features/docs/labs/components/inferCheck.ts";
import {Button} from "@/shared/components/ui/button.tsx";
import {LabEditor} from "@/features/docs/labs/components/LabEditor.tsx";
import {Feedback, Row, SolveArea, TaskActions} from "@/features/docs/labs/components/taskUi.tsx";
import type {Verdict} from "@/features/docs/labs/components/taskStyles.ts";
import {ProofTreeCanvas} from "@/features/proof-tree/components/ProofTreeCanvas.tsx";
import {useTaskId, useTrackedVerdict} from "@/shared/activity/taskTracking.ts";
import {useSavedState} from "@/shared/activity/savedWork.ts";
import {GuideDialog} from "@/shared/components/GuideDialog.tsx";

const GUIDE_STEPS = ["write", "variables", "noType", "check"];
const mapper = new TexMapper();

// Without the outer parentheses typeToString puts around a whole arrow type.
function showType(type: Type): string {
  // Type variables renamed α, β, … in order of appearance; inference numbers them across the whole run.
  const greek = "αβγδεζηθικλμνξοπρστυφχψω";
  const names = new Map<string, string>();
  const text = typeToString(type).replace(/->/g, "→").replace(/[α-ω]'*/g, (name) => {
    if (!names.has(name)) names.set(name, greek[names.size] ?? name);
    return names.get(name)!;
  });
  if (!text.startsWith("(") || !text.endsWith(")")) return text;
  let depth = 0;
  for (let i = 0; i < text.length - 1; i += 1) {
    depth += text[i] === "(" ? 1 : text[i] === ")" ? -1 : 0;
    if (depth === 0) return text;
  }
  return text.slice(1, -1);
}

function InferRow({id, index, source, context, letPolymorphism}: {id?: string; index: number; source: string; context?: string; letPolymorphism: boolean}) {
  const {t} = useTranslation();
  const taskId = useTaskId(id, source);
  const answer = useMemo(() => infer(source, context, letPolymorphism), [source, context, letPolymorphism]);
  const [value, setValue] = useSavedState(taskId && `${taskId}#value`, "");
  const [verdict, setVerdict] = useTrackedVerdict<Verdict>(taskId);

  const check = () => {
    const written = readType(value);
    if (!written) return setVerdict({ok: false, kind: "cannotRead", text: t("inferLab.cannotRead")});
    if (!answer.type) return setVerdict({ok: false, kind: "noType", text: t("labWidgets.tryAgain")});
    if (matches(answer.type, written, true)) return setVerdict({ok: true, text: t("inferLab.correct")});
    if (matches(answer.type, written, false)) return setVerdict({ok: false, kind: "notMostGeneral", text: t("inferLab.notMostGeneral")});
    setVerdict({ok: false, kind: "wrongType", text: t("labWidgets.tryAgain")});
  };

  const claimNoType = () => setVerdict(answer.type
    ? {ok: false, kind: "claimedNoType", text: t("labWidgets.tryAgain")}
    : {ok: true, text: t("inferLab.noTypeCorrect")});

  const texTree = useMemo(() => {
    if (!answer.tree) return undefined;
    mapper.setTypeAliases({});
    mapper.setNblRuleNames(false);
    return mapper.visit(answer.tree);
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
        <LabEditor value={value} onChange={(next) => { setValue(next); setVerdict(undefined); }} onSubmit={check} placeholder={t("inferLab.placeholder")} compact className="w-full max-w-md"/>
        <TaskActions guide={<GuideDialog i18nPrefix="labGuides.infer" steps={GUIDE_STEPS}/>}>
          <Button size="sm" variant="outline" onClick={claimNoType}>{t("inferLab.noType")}</Button>
          <Button size="sm" disabled={!value.trim()} onClick={check}>{t("labWidgets.check")}</Button>
        </TaskActions>
        <Feedback verdict={verdict}/>
      </SolveArea>
    </Row>
  );
}

// "Find the most general type" for each term, under type inference (and let-polymorphism when asked).
export function InferTask({id, terms, context, letPolymorphism = false}: {id?: string; terms: string[]; context?: string; letPolymorphism?: boolean}) {
  return (
    <ol className="list-none space-y-3 print:hidden">
      {terms.map((source, index) => (
        <InferRow key={source} id={id} index={index} source={source} context={context} letPolymorphism={letPolymorphism}/>
      ))}
    </ol>
  );
}
