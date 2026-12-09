export * from "@/domain/ast";
export * from "@/domain/typeTheory";
export * from "@/domain/examples";

export type {Parser} from "@/application/Parser";

export {AntlrParserAdapter, type ParseOptions} from "@/adapter/AntlrParserAdapter";
export {ParseSyntaxError} from "@/adapter/SyntaxErrorListener";

export {Evaluator, type EvaluateOptions} from "@/application/evaluation/Evaluator";
export {helperCandidates, type HelperCandidate} from "@/application/evaluation/helperCollapse";
export * from "@/application/evaluation/type";
export {
  accumulateBindings,
  type BoundEntry,
} from "@/application/evaluation/accumulatedBindings";

export {AstVisitor} from "@/application/AstVisitor";
export {ProofTreeVisitor} from "@/application/ProofTreeVisitor";

export {SLTLCTypeChecker, noMainExpressionMessage, enableFeatureHint, type CheckOptions} from "@/application/typecheck/STLCTypeChecker";
export * from "@/application/typecheck/ProofTree";
export {TypeCheckError} from "@/application/typecheck/TypeCheckError";
export {traceUnification} from "@/application/typecheck/unificationTrace";
export {
  termIndexEquals,
  typeToString,
  metaVarName,
  metaVarTex,
  isTypeVariableName,
  kindToString,
  termIndexToString,
  expandTypeAliases,
  normalizeType,
  typeEquals,
  operatorClass,
  type OperatorClass,
} from "@/application/typecheck/utils";

export {
  AstPrettyPrinter,
  astToText,
} from "@/presentation/AstPrettyPrinter";

export * from "@/presentation/tex/TexMapper";
export * from "@/presentation/tex/texTree";
export {syntaxDerivation, SYNTAX_DEF_RULE, UNTYPED_SYNTAX_RULES, type SyntaxLanguage} from "@/presentation/tex/syntaxDerivation";

export {
  LogicMapper,
  NonStlcProofError,
  isPlainStlcProof,
} from "@/presentation/tex/LogicMapper";

export {GammaRegistry} from "@/presentation/tex/GammaRegistry";

export {
  texTreeToEbproofDocument,
  type ExportTree,
} from "@/presentation/tex/ebproofExport";
export * from "@/nbl/nbl";
export {elaborateNbl} from "@/application/nbl/elaborateNbl";
export {elaborateBuiltins, elaborateProgram, BUILTIN_ARITY} from "@/application/builtins/elaborateBuiltins";
