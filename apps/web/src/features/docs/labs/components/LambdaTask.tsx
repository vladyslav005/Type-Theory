import {useMemo} from "react";
import {useTranslation} from "react-i18next";
import {Button} from "@/shared/components/ui/button.tsx";
import {ConfirmButton} from "@/shared/components/ConfirmButton.tsx";
import {cn} from "@/shared/lib/utils.ts";
import {EvaluationPractice} from "@/features/evaluation/practice/EvaluationPractice.tsx";
import {LabEditor} from "@/features/docs/labs/components/LabEditor.tsx";
import {UNTYPED_LANGUAGE_ID} from "@/features/editor/hooks/setUpEditor.ts";
import {parseUntypedTerm} from "@/shared/lib/manualParse.ts";
import {Feedback, Row, SolveArea, TaskActions, DoneHint} from "@/features/docs/labs/components/taskUi.tsx";
import {appendName, LabContext} from "@/features/docs/labs/components/LabContext.tsx";
import {type Verdict} from "@/features/docs/labs/components/taskStyles.ts";
import {trackTask, useTaskId, useTrackedVerdict} from "@/shared/activity/taskTracking.ts";
import {
  type AnswerProblem,
  decodeChurch,
  equalTerms,
  etaNormal,
  fullyParenthesized,
  isNormalForm,
  labNotation,
  normalize,
  parseAnswer,
  parseLambda,
  printTerm,
  requiredParentheses,
  variableOccurrences,
  withHead,
} from "@/features/docs/labs/lambda/lambdaEngine.ts";
import {useSavedState} from "@/shared/activity/savedWork.ts";
import {SolutionSteps} from "@/features/docs/labs/components/SolutionSteps.tsx";

function useDescribeProblem() {
  const {t} = useTranslation();
  return (problem: AnswerProblem) => problem.kind === "cannotRead"
    ? t("labWidgets.cannotRead", {detail: problem.detail})
    : t(`labWidgets.${problem.kind}`, {names: problem.names.join(", ")});
}

export type LambdaTaskType = "parens" | "scope" | "normal-form" | "church" | "define";

function ParensRow({id, index, source}: {id?: string; index: number; source: string}) {
  const {t} = useTranslation();
  const taskId = useTaskId(id, source);
  const parsed = useMemo(() => parseLambda(source), [source]);
  const [value, setValue] = useSavedState(taskId && `${taskId}#value`, "");
  const [verdict, setVerdict] = useTrackedVerdict<Verdict>(taskId);

  const check = () => {
    if (!parsed.ok) return;
    const typed = parseLambda(value);
    if (!typed.ok) return setVerdict({ok: false, kind: "cannotRead", text: t("labWidgets.cannotRead", {detail: typed.message})});
    if (!equalTerms(typed.term, parsed.term)) return setVerdict({ok: false, kind: "parensChanged", text: t("labWidgets.parensChanged")});
    const missing = requiredParentheses(parsed.term) - (value.match(/\(/g)?.length ?? 0);
    setVerdict(missing > 0
      ? {ok: false, kind: "parensMissing", text: t("labWidgets.parensMissing", {count: missing})}
      : {ok: true, text: t("labWidgets.parensOk")});
  };

  return (
    <Row taskId={taskId} index={index} source={source} solution={parsed.ok ? <code className="font-mono">{fullyParenthesized(parsed.term)}</code> : parsed.message}>
      <SolveArea taskId={taskId} done={t("labWidgets.doneWhen.parens")}>
        <LabEditor value={value} onChange={(next) => { setValue(next); setVerdict(undefined); }} onSubmit={check} placeholder={source} language={UNTYPED_LANGUAGE_ID} compact className="w-full max-w-md"/>
        <TaskActions>
          <Button size="sm" disabled={!value.trim()} onClick={check}>{t("labWidgets.check")}</Button>
        </TaskActions>
      </SolveArea>
      <Feedback verdict={verdict}/>
    </Row>
  );
}

type Mark = "free" | "bound" | undefined;

function ScopeRow({id, index, source}: {id?: string; index: number; source: string}) {
  const {t} = useTranslation();
  const taskId = useTaskId(id, source);
  const parsed = useMemo(() => parseLambda(source), [source]);
  const occurrences = useMemo(() => (parsed.ok ? variableOccurrences(parsed.term) : []), [parsed]);
  const [marks, setMarks] = useSavedState<Mark[]>(taskId && `${taskId}#marks`, []);
  const [checked, setChecked] = useSavedState(taskId && `${taskId}#checked`, false);

  const cycle = (i: number) => {
    setChecked(false);
    setMarks((list) => {
      const next = [...list];
      next[i] = list[i] === undefined ? "free" : list[i] === "free" ? "bound" : undefined;
      return next;
    });
  };

  const pieces: (string | number)[] = [];
  let cursor = 0;
  occurrences.forEach((occurrence, i) => {
    pieces.push(source.slice(cursor, occurrence.column), i);
    cursor = occurrence.column + occurrence.length;
  });
  pieces.push(source.slice(cursor));

  const allCorrect = occurrences.every((occurrence, i) => marks[i] === (occurrence.free ? "free" : "bound"));
  const verdict: Verdict = checked
    ? allCorrect ? {ok: true, text: t("labWidgets.correct")} : {ok: false, text: t("labWidgets.scopeWrong")}
    : undefined;

  return (
    <Row
      taskId={taskId}
      index={index}
      solution={
        <p className="font-mono">
          {pieces.map((piece, i) => typeof piece === "string"
            ? <span key={i}>{piece}</span>
            : <span key={i} className={occurrences[piece].free ? "text-amber-600 dark:text-amber-400" : "text-sky-600 dark:text-sky-400"}>{occurrences[piece].name}</span>)}
        </p>
      }
    >
      {!parsed.ok ? <p className="text-xs text-destructive">{parsed.message}</p> : (
        <>
          <div className="flex gap-3 font-mono text-sm">
            <span className="w-6 shrink-0 text-muted-foreground">{`(${index + 1})`}</span>
            <span className="min-w-0 break-words leading-9">
              {pieces.map((piece, i) => {
                if (typeof piece === "string") return <span key={i} className="whitespace-pre">{piece}</span>;
                const mark = marks[piece];
                const correct = mark === (occurrences[piece].free ? "free" : "bound");
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => cycle(piece)}
                    title={t("labWidgets.scopeToggleHint")}
                    className={cn(
                      "mx-px rounded border px-1 font-mono text-sm transition-colors",
                      !mark && "border-dashed text-foreground hover:bg-muted",
                      mark === "free" && "border-amber-500/60 bg-amber-500/10 text-amber-700 dark:text-amber-400",
                      mark === "bound" && "border-sky-500/60 bg-sky-500/10 text-sky-700 dark:text-sky-400",
                      checked && mark && (correct ? "ring-2 ring-emerald-500/60" : "ring-2 ring-destructive/60"),
                    )}
                  >
                    {occurrences[piece].name}
                  </button>
                );
              })}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">{t("labWidgets.scopeLegend")}</p>
          <DoneHint text={t("labWidgets.doneWhen.scope")}/>
          <TaskActions>
            <ConfirmButton size="sm" variant="ghost" onConfirm={() => { setMarks([]); setChecked(false); }}>{t("lectureWidgets.reset")}</ConfirmButton>
            <Button size="sm" disabled={marks.filter(Boolean).length === 0} onClick={() => { setChecked(true); trackTask(taskId, {ok: allCorrect, kind: allCorrect ? undefined : "scopeWrong"}); }}>{t("labWidgets.check")}</Button>
          </TaskActions>
          <Feedback verdict={verdict}/>
        </>
      )}
    </Row>
  );
}

// Full normalization: any redex may be reduced, so the practice accepts every single reduction step.
function NormalFormRow({id, index, source}: {id?: string; index: number; source: string}) {
  const taskId = useTaskId(id, source);
  const parsed = useMemo(() => parseLambda(source), [source]);
  const normalized = useMemo(() => (parsed.ok ? normalize(parsed.program) : undefined), [parsed]);
  const {t} = useTranslation();

  const solution = normalized && (
    <div className="space-y-2">
      <SolutionSteps evaluation={normalized.evaluation} numerals="church"/>
      {!equalTerms(normalized.result, etaNormal(normalized.result)) && (
        <p className="font-mono">{t("labWidgets.afterEta")} {printTerm(etaNormal(normalized.result))}</p>
      )}
    </div>
  );

  return (
    <Row taskId={taskId} index={index} source={source} solution={parsed.ok ? solution : parsed.message}>
      {normalized && (
        <SolveArea taskId={taskId} done={t("labWidgets.doneWhen.normalForm")}>
          <div className="rounded-lg border bg-background pt-3">
            <EvaluationPractice key={source} evaluation={normalized.evaluation} typeAliases={{}} taskId={taskId} strategyMode="any" parseInput={parseUntypedTerm} language={UNTYPED_LANGUAGE_ID}/>
          </div>
        </SolveArea>
      )}
    </Row>
  );
}

function ChurchRow({id, index, source}: {id?: string; index: number; source: string}) {
  const {t} = useTranslation();
  const describeProblem = useDescribeProblem();
  const taskId = useTaskId(id, source);
  const parsed = useMemo(() => parseLambda(labNotation(source), true), [source]);
  const normalized = useMemo(() => (parsed.ok ? normalize(parsed.program) : undefined), [parsed]);
  const decoded = useMemo(() => (normalized && !normalized.limit ? decodeChurch(normalized.result) : undefined), [normalized]);
  const [value, setValue] = useSavedState(taskId && `${taskId}#value`, "");
  const [verdict, setVerdict] = useTrackedVerdict<Verdict>(taskId);

  const check = () => {
    if (!normalized) return;
    if (normalized.limit) return setVerdict({ok: false, kind: "diverges", text: t("labWidgets.diverges")});
    const typed = parseAnswer(value);
    if (!typed.ok) return setVerdict({ok: false, kind: typed.problem.kind, text: describeProblem(typed.problem)});
    if (!isNormalForm(typed.program, typed.term)) return setVerdict({ok: false, kind: "notNormal", text: t("labWidgets.notNormal")});
    const typedResult = normalize(typed.program);
    setVerdict(!typedResult.limit && equalTerms(typedResult.result, normalized.result)
      ? {ok: true, text: t("labWidgets.correct")}
      : {ok: false, text: t("labWidgets.tryAgain")});
  };

  return (
    <Row
      taskId={taskId}
      index={index}
      source={source}
      solution={normalized && (
        <div className="space-y-2">
          {decoded && <p className="font-mono">{decoded}</p>}
          <SolutionSteps evaluation={normalized.evaluation} numerals="church"/>
        </div>
      )}
    >
      <SolveArea taskId={taskId} done={t("labWidgets.doneWhen.church")}>
        <LabEditor value={value} onChange={(next) => { setValue(next); setVerdict(undefined); }} onSubmit={check} placeholder={t("labWidgets.churchPlaceholder")} language={UNTYPED_LANGUAGE_ID} compact className="w-72"/>
        <LabContext onInsert={(name) => { setValue((v) => appendName(v, name)); setVerdict(undefined); }}/>
        <TaskActions>
          <Button size="sm" disabled={!value.trim()} onClick={check}>{t("labWidgets.check")}</Button>
        </TaskActions>
      </SolveArea>
      <Feedback verdict={verdict}/>
    </Row>
  );
}

export function DefineTask({id, tests, solution, forbid = []}: {id?: string; tests: [string, string][]; solution?: string; forbid?: string[]}) {
  const {t} = useTranslation();
  const describeProblem = useDescribeProblem();
  const taskId = useTaskId(id);
  const [value, setValue] = useSavedState(taskId && `${taskId}#value`, "");
  const [results, setResults] = useSavedState<{call: string; expected: string; ok: boolean}[] | undefined>(taskId && `${taskId}#results`, undefined);
  const [error, setError] = useSavedState<string | undefined>(taskId && `${taskId}#error`, undefined);

  const run = () => {
    const answer = parseAnswer(value, forbid);
    if (!answer.ok) {
      setResults(undefined);
      trackTask(taskId, {ok: false, kind: answer.problem.kind});
      return setError(describeProblem(answer.problem));
    }
    setError(undefined);
    const outcome = tests.map(([args, expected]) => {
      const call = parseLambda(labNotation(`f ${args}`), true);
      const want = parseLambda(labNotation(expected), true);
      const fresh = parseAnswer(value, forbid);
      if (!call.ok || !want.ok || !fresh.ok) return {call: args, expected, ok: false};
      const got = normalize({...fresh.program, term: withHead(call.term, fresh.term)});
      return {call: args, expected, ok: !got.limit && equalTerms(got.result, normalize(want.program).result)};
    });
    const passedCount = outcome.filter((r) => r.ok).length;
    trackTask(taskId, {ok: passedCount === outcome.length, kind: passedCount === outcome.length ? undefined : "tests", score: `${passedCount}/${outcome.length}`});
    setResults(outcome);
  };

  const passed = results?.filter((r) => r.ok).length ?? 0;

  return (
    <ul className="list-none print:hidden">
      <Row taskId={taskId} index={0} solution={solution ? <code className="font-mono">{solution}</code> : undefined}>
        <SolveArea taskId={taskId} done={t("labWidgets.doneWhen.define")}>
          <LabEditor value={value} onChange={(next) => { setValue(next); setResults(undefined); setError(undefined); }} onSubmit={run} placeholder={t("labWidgets.definePlaceholder")} language={UNTYPED_LANGUAGE_ID}/>
          <p className="text-[11px] text-muted-foreground">{t("labWidgets.defineHint")}</p>
          <LabContext hide={forbid} onInsert={(name) => { setValue((v) => appendName(v, name)); setResults(undefined); setError(undefined); }}/>
          <TaskActions>
            <Button size="sm" disabled={!value.trim()} onClick={run}>{t("labWidgets.runTests")}</Button>
          </TaskActions>
        </SolveArea>
        {error && <p className="text-xs text-destructive">{error}</p>}
        {results && (
          <div className="space-y-1.5">
            <p className={cn("text-xs font-medium", passed === results.length ? "text-emerald-600 dark:text-emerald-400" : "text-amber-700 dark:text-amber-400")}>
              {t("labWidgets.testsPassed", {passed, total: results.length})}
            </p>
            <ul className="space-y-0.5 font-mono text-xs">
              {results.map((result, i) => (
                <li key={i} className="flex gap-2">
                  <span className={result.ok ? "text-emerald-600 dark:text-emerald-400" : "text-destructive"}>{result.ok ? "✓" : "✗"}</span>
                  <span>f {result.call} = {result.expected}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Row>
    </ul>
  );
}

export function LambdaTask({id, type, terms = [], tests = [], solution, forbid}: {id?: string; type: LambdaTaskType; terms?: string[]; tests?: [string, string][]; solution?: string; forbid?: string[]}) {
  if (type === "define") return <DefineTask id={id} tests={tests} solution={solution} forbid={forbid}/>;
  return (
    <ol className="space-y-3 list-none print:hidden">
      {terms.map((source, index) => {
        switch (type) {
          case "parens": return <ParensRow key={index} id={id} index={index} source={source}/>;
          case "scope": return <ScopeRow key={index} id={id} index={index} source={source}/>;
          case "normal-form": return <NormalFormRow key={index} id={id} index={index} source={source}/>;
          case "church": return <ChurchRow key={index} id={id} index={index} source={source}/>;
        }
      })}
    </ol>
  );
}
