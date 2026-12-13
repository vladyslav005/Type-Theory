import {DEFAULT_TYPE_THEORY_CONFIG, SLTLCTypeChecker, type ProofTree, type Type} from "@vladyslav005/tt-core";
import {parseProgram} from "@/features/docs/labs/typing/labTyping.ts";

const checker = new SLTLCTypeChecker();

export interface Inferred {
  // Before its constraints are solved: the tree a student builds, and the editor's manual-mode answer key.
  raw?: ProofTree;
  tree?: ProofTree;
  type?: Type;
  error?: string;
}

export function infer(term: string, context: string | undefined, letPolymorphism: boolean): Inferred {
  const read = parseProgram(`${context ? `${context.replace(/;?\s*$/, ";")}\n` : ""}${term}`);
  if (!read.ok) return {error: read.message};
  checker.setTheories({...DEFAULT_TYPE_THEORY_CONFIG, typeInference: true, letPolymorphism});
  const tree = checker.check(read.program);
  const raw = checker.getRawProof() ?? undefined;
  const errors = checker.getErrors();
  return errors.length > 0 ? {raw, tree, error: errors[0].message} : {raw, tree, type: tree.type};
}
