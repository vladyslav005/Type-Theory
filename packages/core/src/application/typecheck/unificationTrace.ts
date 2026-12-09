import type {Type} from "@/domain/ast";
import type {Constraint, UnificationRow, UnificationRun, UnificationScope, UnifyOperation} from "@/application/typecheck/ProofTree.ts";
import {TypeInferenceEngine} from "@/application/typecheck/TypeInferenceEngine.ts";
import {normalizeType, termIndexEquals, typeEquals} from "@/application/typecheck/utils.ts";

const MAX_ROWS = 500;

// The pairwise component equations of two types with the same constructor; undefined when they clash.
function decompose(a: Type, b: Type): [Type, Type][] | undefined {
  switch (a.kind) {
    case "TyArrow":
      return b.kind === "TyArrow" ? [[a.from, b.from], [a.to, b.to]] : undefined;
    case "TupleType":
      return b.kind === "TupleType" && a.elements.length === b.elements.length
        ? a.elements.map((e, i) => [e, b.elements[i]])
        : undefined;
    case "SumType":
      return b.kind === "SumType" ? [[a.left, b.left], [a.right, b.right]] : undefined;
    case "RecordType": {
      if (b.kind !== "RecordType" || a.fields.length !== b.fields.length) return undefined;
      const pairs: [Type, Type][] = [];
      for (const field of a.fields) {
        const match = b.fields.find((f) => f.label === field.label);
        if (!match) return undefined;
        pairs.push([field.type, match.type]);
      }
      return pairs;
    }
    case "VariantType": {
      if (b.kind !== "VariantType" || a.variants.length !== b.variants.length) return undefined;
      const pairs: [Type, Type][] = [];
      for (const variant of a.variants) {
        const match = b.variants.find((v) => v.label === variant.label);
        if (!match) return undefined;
        pairs.push([variant.type, match.type]);
      }
      return pairs;
    }
    case "ListType":
      return b.kind === "ListType" ? [[a.elementType, b.elementType]] : undefined;
    case "TyConstructorApp":
      return b.kind === "TyConstructorApp" ? [[a.func, b.func], [a.arg, b.arg]] : undefined;
    case "TyForall":
      return b.kind === "TyForall" && a.typeVariable === b.typeVariable ? [[a.type, b.type]] : undefined;
    case "RecursiveType":
      return b.kind === "RecursiveType" && a.typeVariable === b.typeVariable ? [[a.type, b.type]] : undefined;
    case "TyConstructorAbs":
      return b.kind === "TyConstructorAbs" && a.typeParam === b.typeParam ? [[a.body, b.body]] : undefined;
    case "TyPi":
      return b.kind === "TyPi" ? [[a.paramType, b.paramType], [a.body, b.body]] : undefined;
    case "TyIndexApp":
      return b.kind === "TyIndexApp" && termIndexEquals(a.arg, b.arg) ? [[a.func, b.func]] : undefined;
    default:
      return undefined;
  }
}

// Replays unify(C) the way the lecture writes it, for display only — the checker's own solver decides typability.
export function traceUnification(
  scope: UnificationScope,
  constraints: Constraint[],
  inferredType: Type,
): UnificationRun {
  const engine = new TypeInferenceEngine();
  const rows: UnificationRow[] = [];
  let sigma: {variable: string; type: Type}[] = [];
  let current = constraints;

  const eliminate = (variable: string, type: Type, equation: Constraint, rest: Constraint[]): UnifyOperation => {
    if (engine.freeTypeVariables(type).has(variable)) return {kind: "fail", equation, reason: "occurs"};
    const step = new Map([[variable, type]]);
    current = rest.map((c) => ({...c, left: engine.applySubstitution(c.left, step), right: engine.applySubstitution(c.right, step)}));
    sigma = [...sigma.map((b) => ({...b, type: engine.applySubstitution(b.type, step)})), {variable, type}];
    return {kind: "eliminate", equation, variable, type};
  };

  while (rows.length < MAX_ROWS) {
    const before = current;
    if (before.length === 0) {
      rows.push({constraints: before, operation: {kind: "done"}});
      const resultType = engine.applySubstitution(inferredType, new Map(sigma.map((b) => [b.variable, b.type])));
      return {scope, rows, sigma, success: true, inferredType, resultType};
    }

    const [equation, ...rest] = before;
    const left = normalizeType(equation.left);
    const right = normalizeType(equation.right);
    let operation: UnifyOperation;

    if (typeEquals(left, right)) {
      operation = {kind: "remove", equation};
      current = rest;
    } else if (left.kind === "TyMetaVar") {
      operation = eliminate(left.name, right, equation, rest);
    } else if (right.kind === "TyMetaVar") {
      operation = eliminate(right.name, left, equation, rest);
    } else {
      const pairs = decompose(left, right);
      if (pairs) {
        const parts = pairs.map(([l, r]) => ({left: l, right: r, pos: equation.pos}));
        operation = {kind: "decompose", equation, parts};
        current = [...parts, ...rest];
      } else {
        operation = {kind: "fail", equation, reason: "clash"};
      }
    }

    rows.push({constraints: before, operation});
    if (operation.kind === "fail") return {scope, rows, sigma, success: false, inferredType};
  }

  return {scope, rows, sigma, success: false, truncated: true, inferredType};
}
