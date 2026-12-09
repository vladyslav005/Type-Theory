import {useCallback, useEffect, useRef, useState} from "react";
import {useTranslation} from "react-i18next";
import {MathJax} from "better-react-mathjax";
import {TexMapper} from "@vladyslav005/tt-core";
import type {Constraint, Type, UnificationRun, UnifyOperation} from "@vladyslav005/tt-core";
import {cn} from "@/shared/lib/utils.ts";

const DEFAULT_WIDTH = 380;
const MIN_WIDTH = 260;
const MAX_WIDTH = 720;

const tex = (type: Type) => TexMapper.typeToTex(type);
const equationTex = (c: Constraint) => `${tex(c.left)} = ${tex(c.right)}`;

// One formula per equation, so a long set wraps instead of scrolling.
function ConstraintSet({constraints}: {constraints: Constraint[]}) {
  if (constraints.length === 0) return <Tex>{"\\emptyset"}</Tex>;
  const last = constraints.length - 1;
  return (
    <span className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
      {constraints.map((c, i) => (
        <Tex key={i}>{`${i === 0 ? "\\{ " : ""}${equationTex(c)}${i === last ? " \\}" : ","}`}</Tex>
      ))}
    </span>
  );
}

function sigmaTex(sigma: UnificationRun["sigma"]): string {
  return sigma.length === 0 ? "[\\,]" : `[${sigma.map((b) => `${tex({kind: "TyMetaVar", id: "", name: b.variable})} \\mapsto ${tex(b.type)}`).join(",\\ ")}]`;
}

export function Tex({children, className}: {children: string; className?: string}) {
  return <MathJax inline className={className} key={children}>{`\\(${children}\\)`}</MathJax>;
}

export function OperationLabel({operation}: {operation: UnifyOperation}) {
  const {t} = useTranslation();
  switch (operation.kind) {
    case "remove":
      return <span>{t("proofTree.walk.op.remove")} <Tex>{equationTex(operation.equation)}</Tex></span>;
    case "eliminate":
      return <span>{t("proofTree.walk.op.eliminate")} <Tex>{`[${tex({kind: "TyMetaVar", id: "", name: operation.variable})} \\mapsto ${tex(operation.type)}]`}</Tex></span>;
    case "decompose":
      return <span>{t("proofTree.walk.op.decompose")} <Tex>{equationTex(operation.equation)}</Tex></span>;
    case "fail":
      return (
        <span className="text-destructive">
          {t(operation.reason === "occurs" ? "proofTree.walk.op.failOccurs" : "proofTree.walk.op.failClash")}{" "}
          <Tex>{equationTex(operation.equation)}</Tex>
        </span>
      );
    case "done":
      return <span>{t("proofTree.walk.op.done")}</span>;
  }
}

function RunConclusion({run}: {run: UnificationRun}) {
  const {t} = useTranslation();
  if (run.truncated) return <p className="text-xs text-muted-foreground">{t("proofTree.walk.truncated")}</p>;
  if (!run.success) return <p className="text-xs text-destructive">{t("proofTree.walk.failed")}</p>;
  const scope = run.scope;
  return (
    <div className="flex flex-col gap-1 text-xs">
      <Tex>{`\\sigma_{mgu} = ${sigmaTex(run.sigma)}`}</Tex>
      {scope.kind !== "program" && run.resultType && (
        <Tex>{`\\sigma_{mgu}(${tex(run.inferredType)}) = ${tex(run.resultType)}`}</Tex>
      )}
      {scope.kind === "let" && run.scheme && scope.generalized && (
        <span>
          {t("proofTree.walk.generalize")}{" "}
          <Tex>{`${scope.name} : ${TexMapper.typeToTex(run.scheme)}`}</Tex>
        </span>
      )}
    </div>
  );
}

interface UnificationPanelProps {
  runs: UnificationRun[];
  // The step being shown; "result" means every run is finished.
  position: {run: number; row: number} | "result";
}

export function UnificationPanel({runs, position}: UnificationPanelProps) {
  const {t} = useTranslation();
  const [width, setWidth] = useState(DEFAULT_WIDTH);
  const dragState = useRef<{startX: number; startWidth: number} | null>(null);
  const activeRow = useRef<HTMLTableRowElement>(null);

  useEffect(() => {
    activeRow.current?.scrollIntoView({block: "nearest"});
  }, [position]);

  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    dragState.current = {startX: e.clientX, startWidth: width};
    const onMove = (moveEvent: PointerEvent) => {
      if (!dragState.current) return;
      const delta = dragState.current.startX - moveEvent.clientX;
      setWidth(Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, dragState.current.startWidth + delta)));
    };
    const onUp = () => {
      dragState.current = null;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }, [width]);

  const lastRun = position === "result" ? runs.length - 1 : position.run;

  return (
    <div className="shrink-0 flex" style={{width}}>
      <div
        onPointerDown={handlePointerDown}
        role="separator"
        aria-orientation="vertical"
        title={t("proofTree.resizePanel")}
        className="w-1.5 shrink-0 cursor-col-resize touch-none hover:bg-primary/25 active:bg-primary/35 transition-colors"
      />
      <div className="flex-1 min-w-0 border-l bg-muted/30 p-3 overflow-y-auto flex flex-col gap-4">
        {runs.slice(0, lastRun + 1).map((run, runIndex) => {
          const isCurrent = position !== "result" && runIndex === position.run;
          const visibleRows = isCurrent ? run.rows.slice(0, position.row + 1) : run.rows;
          const finished = !isCurrent || position.row === run.rows.length - 1;
          const scope = run.scope;
          return (
            <section key={runIndex} className="flex flex-col gap-2">
              <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wide px-1">
                {scope.kind === "program"
                  ? t("proofTree.walk.run.program")
                  : t(scope.kind === "let" ? "proofTree.walk.run.let" : "proofTree.walk.run.global", {name: scope.name})}
              </h4>
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="text-muted-foreground text-left">
                    <th className="font-normal px-1 pb-1 w-6">#</th>
                    <th className="font-normal px-1 pb-1">{t("proofTree.walk.col.constraints")}</th>
                    <th className="font-normal px-1 pb-1">{t("proofTree.walk.col.operation")}</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleRows.map((row, i) => {
                    const active = isCurrent && i === position.row;
                    return (
                      <tr
                        key={i}
                        ref={active ? activeRow : undefined}
                        className={cn("align-top border-t border-border/50", active && "bg-orange-500/10")}
                      >
                        <td className="px-1 py-1.5 tabular-nums text-muted-foreground">{i + 1}</td>
                        <td className="px-1 py-1.5">
                          <ConstraintSet constraints={row.constraints}/>
                        </td>
                        <td className="px-1 py-1.5"><OperationLabel operation={row.operation}/></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {finished && <RunConclusion run={run}/>}
            </section>
          );
        })}
        {position === "result" && <FinalType run={runs.find((run) => run.scope.kind === "program")}/>}
      </div>
    </div>
  );
}

function FinalType({run}: {run: UnificationRun | undefined}) {
  const {t} = useTranslation();
  if (!run?.resultType) return null;
  return (
    <section className="flex flex-col gap-1.5 rounded-lg border border-orange-500/40 bg-orange-500/10 p-2.5 text-xs">
      <h4 className="font-medium">{t("proofTree.walk.mostGeneralType")}</h4>
      <Tex>{`\\sigma_{mgu}(${tex(run.inferredType)}) = ${tex(run.resultType)}`}</Tex>
    </section>
  );
}
