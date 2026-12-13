import {DEFAULT_TYPE_THEORY_CONFIG, SLTLCTypeChecker, type ProofTree, type Type} from "@vladyslav005/tt-core";
import {parseProgram} from "@/features/docs/labs/typing/labTyping.ts";

const BASE_TYPES = new Set(["Nat", "Bool", "Unit", "String"]);

const checker = new SLTLCTypeChecker();

export interface Inferred {
  tree?: ProofTree;
  type?: Type;
  error?: string;
}

export function infer(term: string, context: string | undefined, letPolymorphism: boolean): Inferred {
  const read = parseProgram(`${context ? `${context.replace(/;?\s*$/, ";")}\n` : ""}${term}`);
  if (!read.ok) return {error: read.message};
  checker.setTheories({...DEFAULT_TYPE_THEORY_CONFIG, typeInference: true, letPolymorphism});
  const tree = checker.check(read.program);
  const errors = checker.getErrors();
  return errors.length > 0 ? {tree, error: errors[0].message} : {tree, type: tree.type};
}

// The student's answer: `'a` is written as `a`, so any name other than a base type is a type variable.
export function readType(text: string): Type | undefined {
  const read = parseProgram(`x : ${text.replace(/'(?=[A-Za-z])/g, "").replace(/;\s*$/, "")};`);
  return read.ok ? (read.program.globals[0] as {type?: Type} | undefined)?.type : undefined;
}

const isVariable = (type: any) => type?.kind === "TyMetaVar" || type?.kind === "TyVar" || (type?.kind === "TyIdentifier" && !BASE_TYPES.has(type.name));
const variableName = (type: any): string => type.name ?? type.id;

// Whether `specific` is `general` with its variables replaced; with `oneToOne`, only by distinct variables (a renaming).
export function matches(general: unknown, specific: unknown, oneToOne: boolean): boolean {
  const forward = new Map<string, string>();
  const backward = new Map<string, string>();
  const key = (node: unknown) => JSON.stringify(node, (k, v) => (k === "id" || k === "pos" ? undefined : v));
  const walk = (a: any, b: any): boolean => {
    if (isVariable(a)) {
      if (oneToOne && !isVariable(b)) return false;
      const name = variableName(a);
      const image = oneToOne ? variableName(b) : key(b);
      if (forward.has(name)) return forward.get(name) === image;
      if (oneToOne && backward.has(image)) return false;
      forward.set(name, image);
      backward.set(image, name);
      return true;
    }
    if (isVariable(b)) return false;
    if (Array.isArray(a) || Array.isArray(b)) return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((item, i) => walk(item, b[i]));
    if (!a || !b || typeof a !== "object" || typeof b !== "object") return a === b;
    if (a.kind !== b.kind) return false;
    const keys = new Set([...Object.keys(a), ...Object.keys(b)].filter((k) => k !== "id" && k !== "pos"));
    return [...keys].every((k) => walk(a[k], b[k]));
  };
  return walk(general, specific);
}
