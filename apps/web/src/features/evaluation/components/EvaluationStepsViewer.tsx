import { createContext, memo, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {signalTour} from "@/features/tour/tourSignals.ts";
import { AnimatePresence, motion } from "framer-motion";
import type { Term, Type } from "@vladyslav005/tt-core";
import type { EvaluationResult, ReductionStep } from "@vladyslav005/tt-core";
import { accumulateBindings, type BoundEntry } from "@vladyslav005/tt-core";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/components/ui/button";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, ChevronsDown, ArrowDown, Equal, CheckCircle2, AlertTriangle, XCircle } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { useAppSelector } from "@/shared/hooks/reduxHooks.ts";
import { churchNumeralValue } from "@/features/evaluation/churchNumeral.ts";
import { expandTypeAliases, normalizeType, typeEquals } from "@vladyslav005/tt-core";
import type {TFunction} from "i18next";

// Lets TypeView (nested deep in TermView) resolve type aliases without threading a prop through every case.
// eslint-disable-next-line react-refresh/only-export-components -- shared with the practice mode
export const TypeAliasesContext = createContext<Record<string, Type>>({});

function TypeView({ type }: { type: Type }) {
  const { t } = useTranslation();
  const typeAliases = useContext(TypeAliasesContext);

  switch (type.kind) {
    case "TyIdentifier":
      return <span className="text-blue-600 dark:text-blue-400">{type.name}</span>;
    case "TyArrow":
      return (
        <>
          <TypeView type={type.from} />
          <span className="text-muted-foreground"> → </span>
          <TypeView type={type.to} />
        </>
      );
    case "SumType":
      return (
        <>
          <TypeView type={type.left} />
          <span className="text-muted-foreground"> + </span>
          <TypeView type={type.right} />
        </>
      );
    case "TupleType":
      return (
        <>
          <span className="text-muted-foreground">⟨</span>
          {type.elements.map((e, i) => (
            <span key={i}>
              {i > 0 && <span className="text-muted-foreground"> × </span>}
              <TypeView type={e} />
            </span>
          ))}
          <span className="text-muted-foreground">⟩</span>
        </>
      );
    case "VariantType":
      return (
        <>
          <span className="text-muted-foreground">[</span>
          {type.variants.map((v, i) => (
            <span key={v.label}>
              {i > 0 && <span className="text-muted-foreground">, </span>}
              {v.label}:<TypeView type={v.type} />
            </span>
          ))}
          <span className="text-muted-foreground">]</span>
        </>
      );
    case "RecordType":
      return (
        <>
          <span className="text-muted-foreground">⟨</span>
          {type.fields.map((f, i) => (
            <span key={f.label}>
              {i > 0 && <span className="text-muted-foreground">, </span>}
              {f.label}:<TypeView type={f.type} />
            </span>
          ))}
          <span className="text-muted-foreground">⟩</span>
        </>
      );
    case "TyForall":
      return (
        <>
          <span className="text-purple-600 dark:text-purple-400">∀{type.typeVariable}</span>
          <span className="text-muted-foreground">. </span>
          <TypeView type={type.type} />
        </>
      );
    case "TyMetaVar":
      return <span className="text-muted-foreground italic">{type.name}</span>;
    case "TyConstructorAbs":
      return (
        <>
          <span className="text-teal-600 dark:text-teal-400">λ{type.typeParam}</span>
          <span className="text-muted-foreground">. </span>
          <TypeView type={type.body} />
        </>
      );
    case "TyConstructorApp": {
      const reduced = normalizeType(expandTypeAliases(type, new Map(Object.entries(typeAliases))));
      const isReducible = !typeEquals(reduced, type);

      return (
        <>
          <TypeView type={type.func} />
          <span className="text-muted-foreground"> </span>
          <TypeView type={type.arg} />
          {isReducible && (
            <span
              className="ml-1 rounded px-1 py-0.5 text-xs italic text-teal-600 dark:text-teal-400 bg-teal-500/10"
              title={t("evalSteps.typeLevelReduction")}
            >
              ⇒ <TypeView type={reduced} />
            </span>
          )}
        </>
      );
    }
    case "ListType":
      return (
        <>
          <span className="text-blue-600 dark:text-blue-400">List </span>
          <TypeView type={type.elementType} />
        </>
      );
    case "RecursiveType":
      return (
        <>
          <span className="text-green-600 dark:text-green-400">μ{type.typeVariable}</span>
          <span className="text-muted-foreground">. </span>
          <TypeView type={type.type} />
        </>
      );
  }
}

interface TermViewProps {
  term: Term;
  selectedId?: string;
  resultId?: string;
  errorId?: string;
  // Drop an application's own parentheses (left-associative chains, lambda bodies, the root term).
  bare?: boolean;
  // Something follows this term inside the same parentheses, so a trailing λ must be wrapped.
  trailing?: boolean;
}

const TermNestedContext = createContext(false);

interface Unfold {
  globals: Record<string, Term>;
  expanded: ReadonlySet<string>;
  toggle: (key: string) => void;
}

const UnfoldContext = createContext<Unfold | undefined>(undefined);
// Names bound by an enclosing λ/let/case shadow the global of the same name; the path keeps
// expansions inside one copy of a definition independent of the other copies.
const UnfoldScopeContext = createContext<{bound: ReadonlySet<string>; path: string}>({bound: new Set(), path: ""});

// Defined names inside become clickable: a click shows the definition in place, another click folds it back.
export function UnfoldProvider({ globals, children }: { globals: Record<string, Term> | undefined; children: ReactNode }) {
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());
  if (!globals || Object.keys(globals).length === 0) return <>{children}</>;
  const toggle = (key: string) => setExpanded((current) => {
    const next = new Set(current);
    if (!next.delete(key)) next.add(key);
    return next;
  });
  return <UnfoldContext.Provider value={{ globals, expanded, toggle }}>{children}</UnfoldContext.Provider>;
}

function Binding({ names, children }: { names: string[]; children: ReactNode }) {
  const unfold = useContext(UnfoldContext);
  const scope = useContext(UnfoldScopeContext);
  if (!unfold) return <>{children}</>;
  return (
    <UnfoldScopeContext.Provider value={{ ...scope, bound: new Set([...scope.bound, ...names]) }}>
      {children}
    </UnfoldScopeContext.Provider>
  );
}

function VarView({ term }: { term: Extract<Term, { kind: "Var" }> }) {
  const { t } = useTranslation();
  const unfold = useContext(UnfoldContext);
  const scope = useContext(UnfoldScopeContext);
  const definition = unfold && !scope.bound.has(term.name) ? unfold.globals[term.name] : undefined;
  if (!unfold || !definition) return <span>{term.name}</span>;
  const key = `${scope.path}/${term.id}`;
  const toggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    unfold.toggle(key);
    signalTour("evalUnfold");
  };
  if (!unfold.expanded.has(key)) {
    return (
      <span
        role="button"
        onClick={toggle}
        title={t("evalSteps.unfoldName", { name: term.name })}
        className="cursor-pointer underline decoration-dotted decoration-muted-foreground/70 underline-offset-[3px] hover:decoration-solid hover:decoration-foreground"
      >
        {term.name}
      </span>
    );
  }
  return (
    <span
      role="button"
      onClick={toggle}
      title={t("evalSteps.foldName", { name: term.name })}
      className="cursor-pointer rounded bg-amber-500/10 ring-1 ring-amber-500/30 hover:bg-amber-500/20"
    >
      <span className="text-muted-foreground">(</span>
      <UnfoldScopeContext.Provider value={{ bound: new Set(), path: key }}>
        <TermView term={definition} bare />
      </UnfoldScopeContext.Provider>
      <span className="text-muted-foreground">)</span>
    </span>
  );
}

// Their body runs to the end, so `λx. t s` would read as `λx. (t s)` without the parens.
const EXTENDS_RIGHT = new Set<Term["kind"]>(["Abs", "DummyAbstraction", "TypeAbs", "Let", "IfCondition"]);

export interface TermPick {
  pickedId?: string;
  verdict?: "valid" | "invalid";
  // Without it the term is only explorable: hovering outlines each part.
  onPick?: (id: string, shiftKey: boolean) => void;
  hoveredId?: string;
  onHover?: (id: string | undefined) => void;
}

// eslint-disable-next-line react-refresh/only-export-components -- shared with the practice mode
export const TermPickContext = createContext<TermPick | undefined>(undefined);

export function TermPickProvider({ value, children }: { value: TermPick | undefined; children: ReactNode }) {
  const [hoveredId, setHoveredId] = useState<string | undefined>();
  if (!value) return <TermPickContext.Provider value={undefined}>{children}</TermPickContext.Provider>;
  return (
    <TermPickContext.Provider value={{ ...value, hoveredId, onHover: (id) => { setHoveredId(id); value.onHover?.(id); } }}>
      <span onMouseLeave={() => { setHoveredId(undefined); value.onHover?.(undefined); }}>{children}</span>
    </TermPickContext.Provider>
  );
}

export function TermView(props: TermViewProps) {
  const pick = useContext(TermPickContext);
  const nested = useContext(TermNestedContext);
  const node = (
    <TermNestedContext.Provider value={true}>
      <TermNodeView {...props} bare={props.bare ?? !nested} />
    </TermNestedContext.Provider>
  );
  if (!pick) return node;

  const isPicked = pick.pickedId === props.term.id;
  const isHovered = !isPicked && pick.hoveredId === props.term.id;
  return (
    <span
      onClick={pick.onPick ? (e) => {
        e.stopPropagation();
        pick.onPick?.(props.term.id, e.shiftKey);
      } : undefined}
      onMouseOver={(e) => {
        e.stopPropagation();
        pick.onHover?.(props.term.id);
      }}
      // solid fills: the token colors inside a term would wash out against a tint
      className={cn(
        "rounded-sm px-px",
        pick.onPick && "cursor-pointer",
        isHovered && (pick.onPick
          ? "bg-sky-200 ring-2 ring-sky-500 [&_*]:!text-sky-950 text-sky-950 dark:bg-sky-900 dark:text-sky-50 dark:[&_*]:!text-sky-50"
          : "ring-1 ring-sky-500/70"),
        isPicked && (pick.verdict === "valid"
          ? "bg-emerald-600 ring-2 ring-emerald-300 text-white [&_*]:!text-white"
          : pick.verdict === "invalid"
            ? "bg-red-600 ring-2 ring-red-300 text-white [&_*]:!text-white"
            : "bg-sky-600 ring-2 ring-sky-300 text-white [&_*]:!text-white"),
      )}
    >
      {node}
    </span>
  );
}

function TermNodeView({
  term,
  selectedId,
  resultId,
  errorId,
  bare,
  trailing,
}: TermViewProps) {
  const ids = {selectedId, resultId, errorId};
  const isError = errorId !== undefined && term.id === errorId;
  const isResult = !isError && resultId !== undefined && term.id === resultId;
  const isSelected = !isError && !isResult && selectedId !== undefined && term.id === selectedId;

  const inner = (() => {
    switch (term.kind) {
      case "Var":
        return <VarView term={term} />;
      case "Lit":
        return <span className="text-amber-600 dark:text-amber-400">{term.value}</span>;
      case "Abs":
        return (
          <>
            <span className="text-purple-600 dark:text-purple-400">λ</span>
            <span> {term.param}</span>
            {term.paramType && (
              <>
                <span className="text-muted-foreground"> : </span>
                <TypeView type={term.paramType} />
              </>
            )}
            <span className="text-muted-foreground"> . </span>
            <Binding names={[term.param]}>
              <TermView term={term.body} {...ids} bare trailing={trailing} />
            </Binding>
          </>
        );
      case "App": {
        const followed = bare ? trailing : false;
        const open = <span className="text-muted-foreground">(</span>;
        const close = <span className="text-muted-foreground">)</span>;
        const func = EXTENDS_RIGHT.has(term.func.kind)
          ? <>{open}<TermView term={term.func} {...ids} />{close}</>
          : <TermView term={term.func} {...ids} bare trailing />;
        const arg = term.arg.kind === "App"
          ? <TermView term={term.arg} {...ids} bare={false} />
          : EXTENDS_RIGHT.has(term.arg.kind) && followed
            ? <>{open}<TermView term={term.arg} {...ids} />{close}</>
            : <TermView term={term.arg} {...ids} bare trailing={followed} />;
        return (
          <>
            {!bare && open}
            {func}
            <span className="text-muted-foreground"> </span>
            {arg}
            {!bare && close}
          </>
        );
      }
      case "Let":
        return (
          <>
            <span className="text-emerald-600 dark:text-emerald-400">let </span>
            <span>{term.name}</span>
            <span className="text-muted-foreground"> = </span>
            <TermView term={term.value} selectedId={selectedId} resultId={resultId} errorId={errorId} />
            <span className="text-emerald-600 dark:text-emerald-400"> in </span>
            <Binding names={[term.name]}>
              <TermView term={term.body} selectedId={selectedId} resultId={resultId} errorId={errorId} />
            </Binding>
          </>
        );
      case "Inl":
        return (
          <>
            <span className="text-rose-600 dark:text-rose-400">inl </span>
            <TermView term={term.term} selectedId={selectedId} resultId={resultId} errorId={errorId} />
            <span className="text-muted-foreground"> as </span>
            <TypeView type={term.type} />
          </>
        );
      case "Inr":
        return (
          <>
            <span className="text-pink-600 dark:text-pink-400">inr </span>
            <TermView term={term.term} selectedId={selectedId} resultId={resultId} errorId={errorId} />
            <span className="text-muted-foreground"> as </span>
            <TypeView type={term.type} />
          </>
        );
      case "IfCondition":
        return (
          <>
            <span className="text-cyan-600 dark:text-cyan-400">if </span>
            <TermView term={term.condition} selectedId={selectedId} resultId={resultId} errorId={errorId} />
            <span className="text-cyan-600 dark:text-cyan-400"> then </span>
            <TermView term={term.then} selectedId={selectedId} resultId={resultId} errorId={errorId} />
            {(term.elif ?? []).map((b, i) => (
              <span key={i}>
                <span className="text-cyan-600 dark:text-cyan-400"> elseif </span>
                <TermView term={b.condition} selectedId={selectedId} resultId={resultId} errorId={errorId} />
                <span className="text-cyan-600 dark:text-cyan-400"> then </span>
                <TermView term={b.then} selectedId={selectedId} resultId={resultId} errorId={errorId} />
              </span>
            ))}
            {term.else && (
              <>
                <span className="text-cyan-600 dark:text-cyan-400"> else </span>
                <TermView term={term.else} selectedId={selectedId} resultId={resultId} errorId={errorId} />
              </>
            )}
          </>
        );
      case "Case":
        return (
          <>
            <span className="text-indigo-600 dark:text-indigo-400">case </span>
            <TermView term={term.variable} selectedId={selectedId} resultId={resultId} errorId={errorId} />
            <span className="text-indigo-600 dark:text-indigo-400"> || inl {term.inl.variable} ⇒ </span>
            <Binding names={[term.inl.variable]}>
              <TermView term={term.inl.term} selectedId={selectedId} resultId={resultId} errorId={errorId} />
            </Binding>
            <span className="text-indigo-600 dark:text-indigo-400"> || inr {term.inr.variable} ⇒ </span>
            <Binding names={[term.inr.variable]}>
              <TermView term={term.inr.term} selectedId={selectedId} resultId={resultId} errorId={errorId} />
            </Binding>
          </>
        );
      case "VariantCase":
        return (
          <>
            <span className="text-violet-600 dark:text-violet-400">case </span>
            <TermView term={term.variable} selectedId={selectedId} resultId={resultId} errorId={errorId} />
            <span className="text-violet-600 dark:text-violet-400"> of </span>
            {term.cases.map((c, i) => (
              <span key={i}>
                {i > 0 && <span className="text-violet-600 dark:text-violet-400"> || </span>}
                [{c.label}={c.variable}] ⇒{" "}
                <TermView term={c.body} selectedId={selectedId} resultId={resultId} errorId={errorId} />
              </span>
            ))}
          </>
        );
      case "Variant":
        return (
          <>
            <span className="text-fuchsia-600 dark:text-fuchsia-400">[</span>
            {term.variants.map((v, i) => (
              <span key={i}>
                {i > 0 && <span className="text-muted-foreground">, </span>}
                {v.label}=<TermView term={v.term} selectedId={selectedId} resultId={resultId} errorId={errorId} />
              </span>
            ))}
            <span className="text-fuchsia-600 dark:text-fuchsia-400">] </span>
            <span className="text-muted-foreground">as </span>
            <TypeView type={term.type} />
          </>
        );
      case "Ascribe":
        return (
          <>
            <TermView term={term.term} selectedId={selectedId} resultId={resultId} errorId={errorId} />
            <span className="text-teal-600 dark:text-teal-400"> as </span>
            <TypeView type={term.type} />
          </>
        );
      case "TupleProjection":
        return (
          <>
            <TermView term={term.tuple} selectedId={selectedId} resultId={resultId} errorId={errorId} />
            <span className="text-lime-600 dark:text-lime-400">.{term.index}</span>
          </>
        );
      case "RecordProjection":
        return (
          <>
            <TermView term={term.term} selectedId={selectedId} resultId={resultId} errorId={errorId} />
            <span className="text-orange-600 dark:text-orange-400">.{term.label}</span>
          </>
        );
      case "Record":
        return (
          <>
            <span className="text-orange-600 dark:text-orange-400">⟨</span>
            {term.fields.map((f, i) => (
              <span key={i}>
                {i > 0 && <span className="text-muted-foreground">, </span>}
                {f.label}=<TermView term={f.term} selectedId={selectedId} resultId={resultId} errorId={errorId} />
              </span>
            ))}
            <span className="text-orange-600 dark:text-orange-400">⟩</span>
          </>
        );
      case "Sequencing":
        return (
          <>
            <TermView term={term.first} selectedId={selectedId} resultId={resultId} errorId={errorId} />
            <span className="text-sky-600 dark:text-sky-400">; </span>
            <TermView term={term.second} selectedId={selectedId} resultId={resultId} errorId={errorId} />
          </>
        );
      case "Tuple":
        return (
          <>
            <span className="text-lime-600 dark:text-lime-400">⟨</span>
            {term.elements.map((e, i) => (
              <span key={i}>
                {i > 0 && <span className="text-muted-foreground">, </span>}
                <TermView term={e} selectedId={selectedId} resultId={resultId} errorId={errorId} />
              </span>
            ))}
            <span className="text-lime-600 dark:text-lime-400">⟩</span>
          </>
        );
      case "DummyAbstraction":
        return (
          <>
            <span className="text-violet-600 dark:text-violet-400">λ_</span>
            <span className="text-muted-foreground"> : </span>
            <TypeView type={term.paramType} />
            <span className="text-muted-foreground"> . </span>
            <TermView term={term.body} selectedId={selectedId} resultId={resultId} errorId={errorId} />
          </>
        );
      case "BinOp":
        if (term.operator === "and" || term.operator === "or") {
          return (
            <>
              <span className="text-sky-600 dark:text-sky-400">{term.operator} </span>
              <TermView term={term.left} selectedId={selectedId} resultId={resultId} errorId={errorId} />
              <span> </span>
              <TermView term={term.right} selectedId={selectedId} resultId={resultId} errorId={errorId} />
            </>
          );
        }
        return (
          <>
            <span className="text-muted-foreground">(</span>
            <TermView term={term.left} selectedId={selectedId} resultId={resultId} errorId={errorId} />
            <span className="text-amber-600 dark:text-amber-400"> {term.operator} </span>
            <TermView term={term.right} selectedId={selectedId} resultId={resultId} errorId={errorId} />
            <span className="text-muted-foreground">)</span>
          </>
        );
      case "Fix":
        return (
          <>
            <span className="text-red-600 dark:text-red-400">fix </span>
            <TermView term={term.term} selectedId={selectedId} resultId={resultId} errorId={errorId} />
          </>
        );
      case "TypeAbs":
        return (
          <>
            <span className="text-indigo-600 dark:text-indigo-400">Λ</span>
            <span> {term.typeParam}</span>
            <span className="text-muted-foreground"> . </span>
            <TermView term={term.body} selectedId={selectedId} resultId={resultId} errorId={errorId} />
          </>
        );
      case "TypeApp":
        return (
          <>
            <TermView term={term.term} selectedId={selectedId} resultId={resultId} errorId={errorId} />
            <span className="text-fuchsia-600 dark:text-fuchsia-400"> [</span>
            <TypeView type={term.typeArg} />
            <span className="text-fuchsia-600 dark:text-fuchsia-400">]</span>
          </>
        );
      case "Nil":
        return (
          <>
            <span className="text-blue-600 dark:text-blue-400">nil[</span>
            <TypeView type={term.type} />
            <span className="text-blue-600 dark:text-blue-400">]</span>
          </>
        );
      case "Cons":
        return (
          <>
            <span className="text-blue-600 dark:text-blue-400">cons[</span>
            <TypeView type={term.type} />
            <span className="text-blue-600 dark:text-blue-400">] </span>
            <TermView term={term.head} selectedId={selectedId} resultId={resultId} errorId={errorId} />
            <span className="text-muted-foreground"> </span>
            <TermView term={term.tail} selectedId={selectedId} resultId={resultId} errorId={errorId} />
          </>
        );
      case "IsNil":
        return (
          <>
            <span className="text-blue-600 dark:text-blue-400">isnil[</span>
            <TypeView type={term.type} />
            <span className="text-blue-600 dark:text-blue-400">] </span>
            <TermView term={term.term} selectedId={selectedId} resultId={resultId} errorId={errorId} />
          </>
        );
      case "Head":
        return (
          <>
            <span className="text-blue-600 dark:text-blue-400">head[</span>
            <TypeView type={term.type} />
            <span className="text-blue-600 dark:text-blue-400">] </span>
            <TermView term={term.term} selectedId={selectedId} resultId={resultId} errorId={errorId} />
          </>
        );
      case "Tail":
        return (
          <>
            <span className="text-blue-600 dark:text-blue-400">tail[</span>
            <TypeView type={term.type} />
            <span className="text-blue-600 dark:text-blue-400">] </span>
            <TermView term={term.term} selectedId={selectedId} resultId={resultId} errorId={errorId} />
          </>
        );
      case "Fold":
        return (
          <>
            <span className="text-green-600 dark:text-green-400">fold[</span>
            <TypeView type={term.type} />
            <span className="text-green-600 dark:text-green-400">] </span>
            <TermView term={term.term} selectedId={selectedId} resultId={resultId} errorId={errorId} />
          </>
        );
      case "Unfold":
        return (
          <>
            <span className="text-green-600 dark:text-green-400">unfold[</span>
            <TypeView type={term.type} />
            <span className="text-green-600 dark:text-green-400">] </span>
            <TermView term={term.term} selectedId={selectedId} resultId={resultId} errorId={errorId} />
          </>
        );
      case "Succ":
      case "Pred":
      case "IsZero":
      case "Not": {
        const atomic = term.term.kind === "Lit" || term.term.kind === "Var";
        return (
          <>
            <span className="text-sky-600 dark:text-sky-400">{term.kind.toLowerCase()} </span>
            {!atomic && <span className="text-muted-foreground">(</span>}
            <TermView term={term.term} selectedId={selectedId} resultId={resultId} errorId={errorId} />
            {!atomic && <span className="text-muted-foreground">)</span>}
          </>
        );
      }
    }
  })();

  if (isError) {
    return (
      <span className="bg-destructive/15 text-destructive rounded px-0.5 ring-1 ring-destructive/40 font-semibold">
        {inner}
      </span>
    );
  }

  if (isResult) {
    return (
      <span className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 rounded px-0.5 ring-1 ring-emerald-500/30 font-semibold">
        {inner}
      </span>
    );
  }

  if (isSelected) {
    return (
      <span className="bg-sky-500/15 rounded px-0.5 ring-1 ring-sky-500/50 font-semibold">
        {inner}
      </span>
    );
  }

  return <>{inner}</>;
}

function TermBox({
  term,
  selectedId,
  resultId,
  errorId,
  label,
  hasError,
  globals,
}: {
  term: Term;
  selectedId?: string;
  resultId?: string;
  errorId?: string;
  label: string;
  hasError?: boolean;
  globals?: Record<string, Term>;
}) {
  return (
    <div>
      <div className="text-xs font-medium text-muted-foreground mb-1.5 uppercase tracking-wide">{label}</div>
      <div
        className={cn(
          "p-4 rounded-xl border font-mono text-sm leading-relaxed overflow-x-auto",
          hasError ? "bg-destructive/5 border-destructive/30" : "bg-muted/30",
        )}
      >
        <UnfoldProvider globals={globals}>
          <TermView term={term} selectedId={selectedId} resultId={resultId} errorId={errorId} />
        </UnfoldProvider>
      </div>
    </div>
  );
}

function GammaPanel({
  bindings,
  globals,
  blackBoxes = [],
}: {
  bindings: BoundEntry[];
  globals: Record<string, Term>;
  blackBoxes?: string[];
}) {
  const { t } = useTranslation();
  const globalEntries = Object.entries(globals);
  const hasAny = bindings.length > 0 || globalEntries.length > 0;

  return (
    <div className="w-72 shrink-0 rounded-xl border bg-muted/30 p-4">
      <div className="text-xs font-medium text-muted-foreground mb-3 uppercase tracking-wide">
        {t("evalSteps.gammaHeader")}
      </div>

      {!hasAny && (
        <p className="text-xs text-muted-foreground">{t("evalSteps.noBindings")}</p>
      )}

      {bindings.length > 0 && (
        <div className="flex flex-col gap-2 mb-4">
          {bindings.map((entry) => (
            <div
              key={entry.name}
              className="rounded-lg border border-orange-500/20 bg-orange-500/5 px-2.5 py-1.5 font-mono text-xs overflow-x-auto"
            >
              <span className="text-orange-600 dark:text-orange-400 font-semibold">{entry.name}</span>
              <span className="text-muted-foreground"> = </span>
              <TermView term={entry.value} />
            </div>
          ))}
        </div>
      )}

      {globalEntries.length > 0 && (
        <div>
          <div className="text-[11px] font-medium text-muted-foreground mb-1.5 uppercase tracking-wide">
            {t("evalSteps.globals")}
          </div>
          <div className="flex flex-col gap-2">
            {globalEntries.map(([name, def]) => (
              <div
                key={name}
                className="rounded-lg border bg-background/50 px-2.5 py-1.5 font-mono text-xs overflow-x-auto"
              >
                {blackBoxes.includes(name) && (
                  <span className="mr-1.5 rounded border border-sky-500/30 bg-sky-500/10 px-1 font-sans text-[10px] text-sky-700 dark:text-sky-300">{t("blackBoxes.tag")}</span>
                )}
                <span className="text-blue-600 dark:text-blue-400 font-semibold">{name}</span>
                <span className="text-muted-foreground"> = </span>
                <TermView term={def} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// β and definition lookup get a readable name; every other rule is shown by its name (E-IfTrue, E-Let, …).
function stepRuleLabel(t: TFunction, rule: string | undefined, collapsed?: ReductionStep["collapsed"]): string {
  if (collapsed) return t("evalSteps.collapsedCall", {name: collapsed.name, count: collapsed.steps});
  if (rule === "β") return t("evalSteps.betaReduction");
  if (rule === "definition") return t("evalSteps.definitionReplaced");
  return rule ?? "";
}

function limitMessageKey(limit: EvaluationResult["limit"]): string {
  if (limit === "size") return "evalSteps.sizeLimit";
  if (limit === "time") return "evalSteps.timeLimit";
  return "evalSteps.stepLimit";
}

const EXPLORE_ONLY: TermPick = {};
const CHAIN_WINDOW = 30;

// A real reduction step plus the name→definition replacements that led up to it.
export type DisplayStep = ReductionStep & {unfolded: string[]; rawIndex: number};

function unfoldedName(step: ReductionStep): string | undefined {
  const find = (node: unknown): string | undefined => {
    if (typeof node !== "object" || node === null) return undefined;
    const term = node as {id?: string; kind?: string; name?: string};
    if (term.id === step.selectedId && term.kind === "Var") return term.name;
    for (const [key, value] of Object.entries(node)) {
      if (key === "pos") continue;
      const found = find(value);
      if (found) return found;
    }
    return undefined;
  };
  return find(step.before);
}

// eslint-disable-next-line react-refresh/only-export-components -- shared with the practice mode
export function foldUnfoldings(steps: ReductionStep[]): DisplayStep[] {
  const display: DisplayStep[] = [];
  let pending: ReductionStep[] = [];
  const names = (list: ReductionStep[]) => [...new Set(list.map(unfoldedName).filter((n): n is string => !!n))];
  steps.forEach((step, rawIndex) => {
    if (step.rule === "definition") {
      pending.push(step);
      return;
    }
    display.push({...step, before: pending[0]?.before ?? step.before, unfolded: names(pending), rawIndex});
    pending = [];
  });
  // Trailing replacements are only left when evaluation got stuck or hit a limit; they stay one "=" row.
  if (pending.length > 0) {
    const last = pending[pending.length - 1];
    display.push({...last, before: pending[0].before, unfolded: names(pending.slice(0, -1)), rawIndex: steps.length - 1});
  }
  return display;
}

// "Step n of N" with n editable: type a number and press Enter (or leave the field) to jump there.
function StepCounter({current, total, onJump}: {current: number; total: number; onJump: (index: number) => void}) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState<string | undefined>();
  const [before, after] = t("evalSteps.stepOf", {current: "\u0000", total}).split("\u0000");
  const commit = () => {
    const n = Number(draft);
    if (draft !== undefined && Number.isFinite(n) && draft.trim() !== "") onJump(Math.min(total, Math.max(0, Math.round(n))) - 1);
    setDraft(undefined);
  };
  return (
    <span className="flex items-center text-sm font-medium whitespace-pre">
      {before}
      <input
        value={draft ?? String(current + 1)}
        onChange={(e) => setDraft(e.target.value.replace(/[^\d]/g, ""))}
        onFocus={(e) => e.target.select()}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") { setDraft(undefined); e.currentTarget.blur(); }
        }}
        inputMode="numeric"
        aria-label={t("evalSteps.goToStep", {n: current + 1})}
        style={{width: `${Math.max(String(total).length, 1) + 1.5}ch`}}
        className="rounded border border-transparent bg-transparent px-0.5 text-center font-medium tabular-nums outline-none hover:border-input focus:border-input focus:ring-1 focus:ring-ring"
      />
      {after}
    </span>
  );
}

// M₀ → M₁ → … up to the current step; each Next appends one arrow and one term, so nothing above it moves.
function ReductionChain({
  steps,
  stepIndex,
  isErrorStep,
  stuckTermId,
  onSelect,
  globals,
}: {
  globals?: Record<string, Term>;
  steps: DisplayStep[];
  stepIndex: number;
  isErrorStep: boolean;
  stuckTermId?: string;
  onSelect: (index: number) => void;
}) {
  const { t } = useTranslation();
  const lastRef = useRef<HTMLDivElement>(null);
  // Only the latest rows are rendered: a full chain of thousands of terms freezes the page on a jump.
  const [earlier, setEarlier] = useState(0);
  const from = Math.max(0, stepIndex - CHAIN_WINDOW - earlier);
  const scrollToLast = () => {
    lastRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };

  useEffect(() => {
    scrollToLast();
  }, [stepIndex]);

  const current = steps[stepIndex];
  const termBox = (term: Term, active: boolean, extra: { selectedId?: string; resultId?: string; errorId?: string; hasError?: boolean } = {}) => (
    <div
      className={cn(
        "px-4 py-3 rounded-xl border font-mono text-sm leading-relaxed overflow-x-auto transition-colors duration-300",
        extra.hasError
          ? "bg-destructive/5 border-destructive/30"
          : active ? "bg-muted/40 border-sky-500/40" : "bg-muted/10 text-foreground/70",
      )}
    >
      <UnfoldProvider globals={globals}>
        <TermPickProvider value={EXPLORE_ONLY}>
          <TermView term={term} selectedId={extra.selectedId} resultId={extra.resultId} errorId={extra.errorId} />
        </TermPickProvider>
      </UnfoldProvider>
    </div>
  );

  return (
    <div className="flex flex-col">
      {from > 0 && (
        <button
          type="button"
          onClick={() => setEarlier((n) => n + CHAIN_WINDOW)}
          className="mb-1.5 self-start rounded-md px-2 py-1 text-xs text-muted-foreground hover:bg-muted/50 hover:text-foreground"
        >
          {t("evalSteps.showEarlier", { count: Math.min(CHAIN_WINDOW, from), hidden: from })}
        </button>
      )}
      {termBox(steps[from].before, stepIndex <= from, { selectedId: stepIndex < 0 ? steps[0].selectedId : stepIndex === from ? current.selectedId : undefined })}
      <AnimatePresence initial={false}>
        {steps.slice(from, stepIndex + 1).map((step, offset) => {
          const i = from + offset;
          const isCurrent = i === stepIndex;
          const isStuck = isCurrent && isErrorStep;
          const isNextRedexHolder = i === stepIndex - 1;
          return (
            <motion.div
              key={i}
              initial={isCurrent ? { opacity: 0, height: 0 } : false}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              onAnimationComplete={isCurrent ? scrollToLast : undefined}
              className="overflow-hidden"
            >
              <button
                type="button"
                onClick={() => onSelect(i)}
                className={cn(
                  "flex items-center gap-2 px-2 py-1.5 text-xs rounded-md hover:bg-muted/50 transition-colors",
                  isCurrent ? "text-foreground" : "text-muted-foreground",
                )}
                title={t("evalSteps.clickToInspect")}
              >
                {step.rule === "definition" && !isStuck
                  ? <Equal className="h-3.5 w-3.5 shrink-0" />
                  : step.collapsed && !isStuck
                    ? <ChevronsDown className="h-3.5 w-3.5 shrink-0 text-sky-600 dark:text-sky-400" />
                    : <ArrowDown className={cn("h-3.5 w-3.5 shrink-0", isStuck && "text-destructive")} />}
                <span
                  className={cn(
                    "font-semibold px-1.5 py-0.5 rounded-md",
                    isStuck ? "bg-destructive/10 text-destructive" : "bg-sky-500/10 text-sky-600 dark:text-sky-400",
                  )}
                >
                  {i + 1}
                </span>
                <span>{isStuck ? t("evalSteps.stuck") : stepRuleLabel(t, step.rule, step.collapsed)}</span>
                {step.unfolded.length > 0 && (
                  <span className="text-muted-foreground/80">
                    · {t("evalSteps.unfolded")} <span className="font-mono">{step.unfolded.join(", ")}</span>
                  </span>
                )}
              </button>
              <div ref={isCurrent ? lastRef : undefined} className="scroll-mb-4">
                {isCurrent
                  ? termBox(step.after, true, isStuck ? { errorId: stuckTermId, hasError: true } : { resultId: step.resultId })
                  : termBox(step.after, isNextRedexHolder, isNextRedexHolder ? { selectedId: current.selectedId } : {})}
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

interface EvaluationStepsViewerProps {
  evaluation: EvaluationResult;
  typeAliases?: Record<string, Type>;
  showGamma: boolean;
  blackBoxes?: string[];
  // Which numeral hint to show; defaults to the editor's selected language.
  numerals?: Numerals;
}

type Numerals = "church" | "nbl" | "none";

function nblNumeralValue(term: Term): number | null {
  let count = 0;
  let current = term;
  while (current.kind === "Succ") {
    count += 1;
    current = current.term;
  }
  return count > 0 && current.kind === "Lit" && current.value === "0" ? count : null;
}

// Wraps EvaluationStepsViewerInner so its early returns don't each need the provider individually.
function ChurchNumeralHint({ term, numerals }: { term: Term; numerals?: Numerals }) {
  const { t } = useTranslation();
  const theories = useAppSelector((state) => state.term.enabledTheories);
  const kind = numerals ?? (theories.untyped ? "church" : theories.nbl ? "nbl" : "none");
  const nbl = kind === "nbl";
  const value = kind === "church" ? churchNumeralValue(term) : nbl ? nblNumeralValue(term) : null;
  if (value === null) return null;
  return (
    <div className="mt-2 text-xs text-muted-foreground">
      {t(nbl ? "evalSteps.nblNumeral" : "evalSteps.churchNumeral")}: <span className="font-mono font-semibold text-foreground">{value}</span>
    </div>
  );
}

const DOT_WINDOW = 4;

// long traces can't render one dot each; keep a window around the current step
function visibleDotIndexes(total: number, current: number): (number | null)[] {
  if (total <= 2 * DOT_WINDOW + 5) return Array.from({length: total}, (_, i) => i);
  const from = Math.max(1, current - DOT_WINDOW);
  const to = Math.min(total - 2, current + DOT_WINDOW);
  const result: (number | null)[] = [0];
  if (from > 1) result.push(null);
  for (let i = from; i <= to; i += 1) result.push(i);
  if (to < total - 2) result.push(null);
  result.push(total - 1);
  return result;
}

const EMPTY_ALIASES: Record<string, Type> = {};

export const EvaluationStepsViewer = memo(function EvaluationStepsViewer({ evaluation, typeAliases = EMPTY_ALIASES, showGamma, blackBoxes, numerals }: EvaluationStepsViewerProps) {
  return (
    <TypeAliasesContext.Provider value={typeAliases}>
      <EvaluationStepsViewerInner
        evaluation={evaluation}
        showGamma={showGamma}
        blackBoxes={blackBoxes}
        numerals={numerals}
      />
    </TypeAliasesContext.Provider>
  );
});

interface EvaluationStepsViewerInnerProps {
  evaluation: EvaluationResult;
  showGamma: boolean;
  blackBoxes?: string[];
  numerals?: Numerals;
}

function EvaluationStepsViewerInner({ evaluation, showGamma, blackBoxes, numerals }: EvaluationStepsViewerInnerProps) {
  const { t } = useTranslation();
  // -1 is the start: only the original term, before any reduction.
  const [stepIndex, setStepIndex] = useState(-1);
  useEffect(() => {
    if (stepIndex >= 0) signalTour("evalViewerStep");
  }, [stepIndex]);

  const { steps: rawSteps, result, reachedStepLimit, errors, globals } = evaluation;
  const steps = useMemo(() => foldUnfoldings(rawSteps), [rawSteps]);

  const hasErrors = errors && errors.length > 0;
  const stuckTermId = errors?.[0]?.stuckTermId;
  // Whatever `result` holds when reduction stopped without erroring — only actually a normal
  // form (nothing left to reduce) if it got there on its own, not because we cut it off.
  const isFullyReduced = !reachedStepLimit;

  const bindingsAtCurrentStep = useMemo(
    () => accumulateBindings(rawSteps, steps[stepIndex]?.rawIndex ?? -1),
    [rawSteps, steps, stepIndex],
  );

  if (steps.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        <div className="p-4 rounded-xl bg-muted/30 border text-center">
          <p className="text-sm text-muted-foreground">
            {hasErrors
              ? t("evalSteps.alreadyStuck")
              : t("evalSteps.alreadyNormal")}
          </p>
        </div>
        <TermBox term={result} label={hasErrors ? t("evalSteps.stuckTerm") : t("evalSteps.normalForm")} errorId={stuckTermId} hasError={hasErrors} globals={globals} />
        {!hasErrors && <ChurchNumeralHint term={result} numerals={numerals} />}
        {hasErrors && (
          <div className="flex items-start gap-2 p-3 rounded-xl bg-destructive/5 border border-destructive/20 text-destructive text-sm">
            <XCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{errors[0].message}</span>
          </div>
        )}
      </div>
    );
  }

  const isFirstStep = stepIndex === -1;
  const isLastStep = stepIndex === steps.length - 1;
  const isErrorStep = isLastStep && hasErrors;
  // Waits for the last step's own fade-in so the two don't arrive at once.
  const afterLastStep = {
    initial: {opacity: 0, y: 6},
    animate: {opacity: 1, y: 0},
    transition: {duration: 0.25, ease: "easeOut" as const, delay: 0.25},
  };

  return (
    <div className="flex flex-col gap-4 h-full overflow-y-auto [&>*]:shrink-0">
      {/* Navigation */}
      <div className="flex items-center justify-between gap-3 sticky top-0 backdrop-blur-sm py-1 z-10" data-tour="eval-stepper">
        <div className="flex items-center gap-1.5 shrink-0">
          <Button
            size="icon"
            variant="outline"
            className="h-8 w-8"
            onClick={() => setStepIndex(-1)}
            disabled={isFirstStep}
            title={t("evalSteps.first")}
            aria-label={t("evalSteps.first")}
          >
            <ChevronsLeft className="h-4 w-4" />
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setStepIndex((i) => Math.max(-1, i - 1))}
            disabled={isFirstStep}
          >
            <ChevronLeft className="h-4 w-4" />
            {t("evalSteps.prev")}
          </Button>
        </div>

        <div className="flex flex-col items-center gap-1.5 flex-1 min-w-0">
          <StepCounter current={stepIndex} total={steps.length} onJump={setStepIndex}/>
          <div className="flex items-center gap-1">
            {visibleDotIndexes(steps.length + 1, stepIndex + 1).map((dot, slot) => {
              if (dot === null) {
                return <span key={`gap-${slot}`} className="text-xs leading-none text-muted-foreground/60">…</span>;
              }
              const i = dot - 1;
              const isLast = i === steps.length - 1;
              const isActive = i === stepIndex;
              return (
                <button
                  key={i}
                  onClick={() => setStepIndex(i)}
                  className={cn(
                    "h-1.5 rounded-full transition-all duration-200",
                    isActive
                      ? isLast && hasErrors
                        ? "w-4 bg-destructive"
                        : "w-4 bg-sky-500"
                      : isLast && hasErrors
                        ? "w-1.5 bg-destructive/40 hover:bg-destructive/70"
                        : "w-1.5 bg-muted-foreground/30 hover:bg-muted-foreground/60",
                  )}
                  aria-label={t("evalSteps.goToStep", {n: i + 1})}
                />
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setStepIndex((i) => Math.min(steps.length - 1, i + 1))}
            disabled={isLastStep}
          >
            {t("evalSteps.next")}
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button
            size="icon"
            variant="outline"
            className="h-8 w-8"
            onClick={() => setStepIndex(steps.length - 1)}
            disabled={isLastStep}
            title={t("evalSteps.last")}
            aria-label={t("evalSteps.last")}
          >
            <ChevronsRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Step display */}
      <div className="flex gap-4 items-start">
        <div className="flex-1 min-w-0 flex flex-col gap-4">
          <ReductionChain
            steps={steps}
            stepIndex={stepIndex}
            isErrorStep={!!isErrorStep}
            stuckTermId={stuckTermId}
            onSelect={setStepIndex}
            globals={globals}
          />

          {isErrorStep && (
            <motion.div key={`end-${stepIndex}`} {...afterLastStep} className="flex items-start gap-2 p-3 rounded-xl bg-destructive/5 border border-destructive/20 text-destructive text-sm">
              <XCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{errors![0].message}</span>
            </motion.div>
          )}

          {isLastStep && !hasErrors && (
            <motion.div key={`end-${stepIndex}`} {...afterLastStep} className={cn(
              "p-4 rounded-xl border",
              isFullyReduced ? "bg-emerald-500/5 border-emerald-500/20" : "bg-yellow-500/5 border-yellow-500/20",
            )}>
              <div className="flex items-center gap-2 mb-2">
                {isFullyReduced
                  ? <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-500" />
                  : <AlertTriangle className="h-4 w-4 text-yellow-700 dark:text-yellow-500" />}
                <span className={cn(
                  "text-xs font-medium uppercase tracking-wide",
                  isFullyReduced ? "text-emerald-600 dark:text-emerald-500" : "text-yellow-700 dark:text-yellow-500",
                )}>
                  {t(isFullyReduced ? "evalSteps.finalResult" : "evalSteps.stoppedResult")}
                </span>
              </div>
              <div className="font-mono text-sm overflow-x-auto">
                <UnfoldProvider globals={globals}>
                  <TermView term={result} />
                </UnfoldProvider>
              </div>
              <ChurchNumeralHint term={result} numerals={numerals} />
            </motion.div>
          )}
        </div>

        {showGamma && <GammaPanel bindings={bindingsAtCurrentStep} globals={globals} blackBoxes={blackBoxes} />}
      </div>

      {reachedStepLimit && (
        <div className="flex items-start gap-2 p-3 rounded-xl bg-yellow-500/5 border border-yellow-500/20 text-yellow-700 dark:text-yellow-500 text-sm">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{t(limitMessageKey(evaluation.limit))}</span>
        </div>
      )}
    </div>
  );
}
