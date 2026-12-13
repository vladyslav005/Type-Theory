import type {Program} from "@vladyslav005/tt-core";
import {useCallback, useMemo, useState, useEffect, useLayoutEffect, useRef, forwardRef, useImperativeHandle} from "react";
import {createPortal} from "react-dom";
import {useTranslation} from "react-i18next";
import {
  applyEdgeChanges,
  applyNodeChanges,
  addEdge,
  ReactFlow,
  Background,
  Panel,
  SelectionMode,
  type NodeTypes,
  type Connection,
  type Node,
  type Edge,
  useReactFlow,
  type OnConnectStart,
  type OnConnectEnd,
} from "@xyflow/react";
import '@xyflow/react/dist/style.css';
import {useTheme} from "next-themes";
import type {AstFlowGraph} from "@/shared/presentation/flow/types.ts";
import {AbstractionFlowNode} from "@/features/ast/components/ast/flow/AbstractionFlowNode.tsx";
import {VariableFlowNode} from "@/features/ast/components/ast/flow/VariableFlowNode.tsx";
import {ApplicationFlowNode} from "@/features/ast/components/ast/flow/ApplicationFlowNode.tsx";
import {ProgramFlowNode} from "@/features/ast/components/ast/flow/ProgramFlowNode.tsx";
import {FunDeclFlowNode} from "@/features/ast/components/ast/flow/FunDeclFlowNode.tsx";
import {VarDeclFlowNode} from "@/features/ast/components/ast/flow/VarDeclFlowNode.tsx";
import {TypeAliasDeclFlowNode} from "@/features/ast/components/ast/flow/TypeAliasDeclFlowNode.tsx";
import {LiteralFlowNode} from "@/features/ast/components/ast/flow/LiteralFlowNode.tsx";
import {Button} from "@/shared/components/ui/button.tsx";
import {Input} from "@/shared/components/ui/input.tsx";
import {graphToAst} from "@/features/ast/hooks/graphToAst";
import {layoutCardTrees} from "@/features/ast/hooks/layoutAstFlow.ts";
import {useFitViewOnChange} from "@/features/ast/hooks/useFitViewOnChange.ts";
import {TyIdentifierFlowNode} from "@/features/ast/components/ast/flow/TyIdentifierFlowNode";
import {TyArrowFlowNode} from "@/features/ast/components/ast/flow/TyArrowFlowNode";
import {SumTypeFlowNode} from "@/features/ast/components/ast/flow/SumTypeFlowNode";
import {TupleTypeFlowNode} from "@/features/ast/components/ast/flow/TupleTypeFlowNode";
import {VariantTypeFlowNode} from "@/features/ast/components/ast/flow/VariantTypeFlowNode";
import {RecordTypeFlowNode} from "@/features/ast/components/ast/flow/RecordTypeFlowNode";
import {InlFlowNode} from "@/features/ast/components/ast/flow/InlFlowNode";
import {InrFlowNode} from "@/features/ast/components/ast/flow/InrFlowNode";
import {IfConditionFlowNode} from "@/features/ast/components/ast/flow/IfConditionFlowNode";
import {CaseFlowNode} from "@/features/ast/components/ast/flow/CaseFlowNode";
import {VariantCaseFlowNode} from "@/features/ast/components/ast/flow/VariantCaseFlowNode";
import {VariantFlowNode} from "@/features/ast/components/ast/flow/VariantFlowNode";
import {AscribeFlowNode} from "@/features/ast/components/ast/flow/AscribeFlowNode";
import {TupleProjectionFlowNode} from "@/features/ast/components/ast/flow/TupleProjectionFlowNode";
import {RecordProjectionFlowNode} from "@/features/ast/components/ast/flow/RecordProjectionFlowNode";
import {RecordFlowNode} from "@/features/ast/components/ast/flow/RecordFlowNode";
import {SequencingFlowNode} from "@/features/ast/components/ast/flow/SequencingFlowNode";
import {TupleFlowNode} from "@/features/ast/components/ast/flow/TupleFlowNode";
import {DummyAbstractionFlowNode} from "@/features/ast/components/ast/flow/DummyAbstractionFlowNode";
import {LetFlowNode} from "@/features/ast/components/ast/flow/LetFlowNode";
import {BinOpFlowNode} from "@/features/ast/components/ast/flow/BinOpFlowNode";
import {FixFlowNode} from "@/features/ast/components/ast/flow/FixFlowNode";
import {NblOpFlowNode} from "@/features/ast/components/ast/flow/NblOpFlowNode";
import {TypeAbstractionFlowNode} from "@/features/ast/components/ast/flow/TypeAbstractionFlowNode";
import {TypeApplicationFlowNode} from "@/features/ast/components/ast/flow/TypeApplicationFlowNode";
import {TyForallFlowNode} from "@/features/ast/components/ast/flow/TyForallFlowNode";
import {TyConstructorAbsFlowNode} from "@/features/ast/components/ast/flow/TyConstructorAbsFlowNode";
import {TyConstructorAppFlowNode} from "@/features/ast/components/ast/flow/TyConstructorAppFlowNode";
import {TyPiFlowNode} from "@/features/ast/components/ast/flow/TyPiFlowNode";
import {TyIndexAppFlowNode} from "@/features/ast/components/ast/flow/TyIndexAppFlowNode";
import {TypeConstructorDeclFlowNode} from "@/features/ast/components/ast/flow/TypeConstructorDeclFlowNode";
import {NilFlowNode} from "@/features/ast/components/ast/flow/NilFlowNode";
import {ConsFlowNode} from "@/features/ast/components/ast/flow/ConsFlowNode";
import {IsNilFlowNode} from "@/features/ast/components/ast/flow/IsNilFlowNode";
import {HeadFlowNode} from "@/features/ast/components/ast/flow/HeadFlowNode";
import {TailFlowNode} from "@/features/ast/components/ast/flow/TailFlowNode";
import {ListTypeFlowNode} from "@/features/ast/components/ast/flow/ListTypeFlowNode";
import {FoldFlowNode} from "@/features/ast/components/ast/flow/FoldFlowNode";
import {UnfoldFlowNode} from "@/features/ast/components/ast/flow/UnfoldFlowNode";
import {RecursiveTypeFlowNode} from "@/features/ast/components/ast/flow/RecursiveTypeFlowNode";
import {KindStarFlowNode} from "@/features/ast/components/ast/flow/KindStarFlowNode.tsx";
import {KindArrowFlowNode} from "@/features/ast/components/ast/flow/KindArrowFlowNode.tsx";
import {Undo2, Redo2, LayoutGrid, Crosshair, Trash2, Eraser} from "lucide-react";
import {Tip} from "@/shared/components/Tip.tsx";
import {AstStyleToggle} from "@/features/ast/components/ast/lecture/AstStyleToggle.tsx";
import {LectureEditableNode} from "@/features/ast/components/ast/lecture/LectureEditableNode.tsx";
import {emptyTermSlots, SLOT_NODE_TYPE, toEditableLectureView} from "@/features/ast/components/ast/lecture/lectureTree.ts";
import {withNodeActions} from "@/features/ast/components/ast/flow/NodeActions.tsx";
import {LectureSlotNode} from "@/features/ast/components/ast/lecture/LectureSlotNode.tsx";
import {AddChildContext} from "@/features/ast/components/ast/flow/addChildContext.ts";
import type {AstViewStyle} from "@/features/ast/hooks/useAstViewStyle.ts";
import {AST_NODE_PALETTE, TERM_NODE_TYPES} from "@/features/ast/components/ast-editor/astNodePalette.ts";

const HANDLE_LABELS: Record<string, string> = {
  "global-decl": "decl",
  "term": "term",
  "body": "body",
  "paramType": "param",
  "type": "type",
  "value": "value",
  "left": "fn",
  "right": "arg",
  "from": "from",
  "to": "to",
  "condition": "cond",
  "then": "then",
  "else": "else",
  "variable": "scrutinee",
  "inl-term": "inl",
  "inr-term": "inr",
  "tuple": "tuple",
  "first": "1st",
  "second": "2nd",
  "leftOperand": "left",
  "rightOperand": "right",
  "typeArg": "[T]",
};

export interface AstProps {
  AST: Program,
  setAST: (ast: Program) => void,
  graph: AstFlowGraph,
  setGraph:  React.Dispatch<React.SetStateAction<AstFlowGraph>>,
  // Limits the drop-to-create menu to the node types a task needs, like the palette.
  allowedTypes?: string[],
  // Builders keep only the essential tools: no box select, clear-all (they have Reset) or minimap.
  compactToolbar?: boolean,
  // "lecture" shows the same graph as a textbook tree, still editable (lab builders); omitted means cards.
  viewStyle?: AstViewStyle,
  onViewStyleChange?: (style: AstViewStyle) => void,
}

export interface AstEditorHandle {
  addStandaloneNode: (nodeType: string) => void;
  requestFitView: () => void;
}

function TypeFlowNodeDispatch(props: any) {
  const kind = (props.data?.term as any)?.kind;
  switch (kind) {
    case "TyArrow":
      return <TyArrowFlowNode {...props} />;
    case "SumType":
      return <SumTypeFlowNode {...props} />;
    case "TupleType":
      return <TupleTypeFlowNode {...props} />;
    case "VariantType":
      return <VariantTypeFlowNode {...props} />;
    case "RecordType":
      return <RecordTypeFlowNode {...props} />;
    case "TyForall":
      return <TyForallFlowNode {...props} />;
    case "TyConstructorAbs":
      return <TyConstructorAbsFlowNode {...props} />;
    case "TyConstructorApp":
      return <TyConstructorAppFlowNode {...props} />;
    case "TyPi":
      return <TyPiFlowNode {...props} />;
    case "TyIndexApp":
      return <TyIndexAppFlowNode {...props} />;
    case "ListType":
      return <ListTypeFlowNode {...props} />;
    case "RecursiveType":
      return <RecursiveTypeFlowNode {...props} />;
    default:
      return <TyIdentifierFlowNode {...props} />;
  }
}

function KindFlowNodeDispatch(props: any) {
  const kind = (props.data?.term as any)?.kind;
  switch (kind) {
    case "KindArrow":
      return <KindArrowFlowNode {...props} />;
    default:
      return <KindStarFlowNode {...props} />;
  }
}

const nodeTypes: NodeTypes = {
  program: ProgramFlowNode,
  funDecl: FunDeclFlowNode,
  varDecl: VarDeclFlowNode,
  typeAliasDecl: TypeAliasDeclFlowNode,
  typeConstructorDecl: TypeConstructorDeclFlowNode,
  abstraction: AbstractionFlowNode,
  variable: VariableFlowNode,
  application: ApplicationFlowNode,
  literal: LiteralFlowNode,
  type: TypeFlowNodeDispatch,
  kind: KindFlowNodeDispatch,
  inl: InlFlowNode,
  inr: InrFlowNode,
  ifCondition: IfConditionFlowNode,
  case: CaseFlowNode,
  variantCase: VariantCaseFlowNode,
  variant: VariantFlowNode,
  ascribe: AscribeFlowNode,
  tupleProjection: TupleProjectionFlowNode,
  recordProjection: RecordProjectionFlowNode,
  record: RecordFlowNode,
  sequencing: SequencingFlowNode,
  tuple: TupleFlowNode,
  dummyAbstraction: DummyAbstractionFlowNode,
  let: LetFlowNode,
  binOp: BinOpFlowNode,
  fix: FixFlowNode,
  nblOp: NblOpFlowNode,
  typeAbs: TypeAbstractionFlowNode,
  typeApp: TypeApplicationFlowNode,
  nil: NilFlowNode,
  cons: ConsFlowNode,
  isNil: IsNilFlowNode,
  headOp: HeadFlowNode,
  tailOp: TailFlowNode,
  fold: FoldFlowNode,
  unfold: UnfoldFlowNode,
} as NodeTypes;

// Cards get the selected-node toolbar ("insert a node above") around them.
const cardNodeTypes: NodeTypes = Object.fromEntries(Object.entries(nodeTypes).map(([key, Card]) => [key, withNodeActions(Card as any)]));

// Nodes that are not terms: no "insert above" for them.
const NON_TERM_NODE_TYPES = new Set(["program", "funDecl", "varDecl", "typeAliasDecl", "typeConstructorDecl", "type", "kind", SLOT_NODE_TYPE]);

const lectureNodeTypes: NodeTypes = {
  ...Object.fromEntries(Object.keys(nodeTypes).map((key) => [key, LectureEditableNode])),
  [SLOT_NODE_TYPE]: LectureSlotNode,
};

const PALETTE_ITEMS = new Map(AST_NODE_PALETTE.flatMap((category) => category.groups.flatMap((group) => group.items)).map((item) => [item.type, item]));


// Whether a new node of this type has a term slot, so it can be inserted above another node.
function hasChildSlot(nodeType: string): boolean {
  if (nodeType === "abstraction" || nodeType === "application") return true;
  const skeleton = makeDefaultTermNode(nodeType, "probe");
  return !!skeleton && emptyTermSlots("probe", skeleton.term, []).length > 0;
}

type AddOnDropKind = "decl" | "term" | "type" | "kind" | "kindOrType";

// Node kinds whose handles always point at further types. TyIndexApp is
// excluded — its "arg" handle is a term index, not a type.
const TYPE_SOURCE_KINDS = new Set(["TyIdentifier", "TyArrow", "SumType", "TupleType", "VariantType", "RecordType", "TyForall", "TyConstructorAbs", "TyConstructorApp", "TyPi", "ListType", "RecursiveType"]);

// Handle names are reused across term and type nodes, so the source node's
// own kind disambiguates which context a handle belongs to.
function expectedChildKind(sourceKind: string | undefined, handleId: string | undefined): AddOnDropKind | null {
  if (!handleId) return null;
  if (handleId === "global-decl") return "decl";
  // paramKind (TyConstructorAbs / TypeConstructorDecl) always points at a Kind node.
  if (handleId === "paramKind") return "kind";
  // KindArrow.to is always another Kind, but .from is Kind | Type — System λP's dependent
  // kind (e.g. "Nat -> @") connects an ordinary Type node there instead of a Kind node.
  if (sourceKind === "KindArrow" && handleId === "to") return "kind";
  if (sourceKind === "KindArrow" && handleId === "from") return "kindOrType";
  if (sourceKind && TYPE_SOURCE_KINDS.has(sourceKind)) return "type";
  if (handleId === "type" || handleId === "paramType" || handleId === "typeArg") return "type";
  return "term";
}

const VALID_NODE_TYPES_BY_KIND: Record<AddOnDropKind, string[]> = {
  decl: ["funDecl", "varDecl", "typeAliasDecl"],
  term: TERM_NODE_TYPES,
  type: ["typeVar", "typeArrow", "sumType", "tupleType", "variantType", "recordType", "forallType", "typeConstructorAbs", "typeConstructorApp", "typePi", "typeIndexApp", "listType", "recursiveType"],
  kind: ["kindStar", "kindArrow"],
  // What "from" on a KindArrow can create fresh: any Kind, or (for the System λP dependent
  // case) a plain type name — the full Type palette is overkill for something that's almost
  // always just a base type like "Nat".
  kindOrType: ["kindStar", "kindArrow", "typeVar"],
};

// Skeleton for each newly-added node kind; null for the original 8 kinds.
function makeDefaultTermNode(nodeType: string, id: string): { type: string; term: any } | null {
  switch (nodeType) {
    case "succ":
    case "pred":
    case "iszero":
    case "not":
      return {
        type: "nblOp",
        term: {
          id, kind: nodeType === "succ" ? "Succ" : nodeType === "pred" ? "Pred" : nodeType === "iszero" ? "IsZero" : "Not",
          term: { id: `${id}-term`, kind: "Lit", value: nodeType === "not" ? "true" : "0" },
        },
      };
    case "inl":
    case "inr":
      return {
        type: nodeType,
        term: {
          id, kind: nodeType === "inl" ? "Inl" : "Inr",
          term: { id: `${id}-term`, kind: "Var", name: "x" },
          type: {
            id: `${id}-type`, kind: "SumType",
            left: { id: `${id}-left`, kind: "TyIdentifier", name: "A" },
            right: { id: `${id}-right`, kind: "TyIdentifier", name: "B" },
          },
        },
      };
    case "ifCondition":
      return {
        type: "ifCondition",
        term: {
          id, kind: "IfCondition",
          condition: { id: `${id}-cond`, kind: "Lit", value: "true" },
          then: { id: `${id}-then`, kind: "Var", name: "x" },
        },
      };
    case "case":
      return {
        type: "case",
        term: {
          id, kind: "Case",
          variable: { id: `${id}-variable`, kind: "Var", name: "s" },
          inl: { variable: "x", term: { id: `${id}-inl`, kind: "Var", name: "x" } },
          inr: { variable: "y", term: { id: `${id}-inr`, kind: "Var", name: "y" } },
        },
      };
    case "variantCase":
      return {
        type: "variantCase",
        term: {
          id, kind: "VariantCase",
          variable: { id: `${id}-variable`, kind: "Var", name: "s" },
          cases: [{ label: "l1", variable: "x", body: { id: `${id}-case-0`, kind: "Var", name: "x" } }],
        },
      };
    case "variant":
      return {
        type: "variant",
        term: {
          id, kind: "Variant",
          type: {
            id: `${id}-type`, kind: "VariantType",
            variants: [{ label: "l1", type: { id: `${id}-type-f0`, kind: "TyIdentifier", name: "T" } }],
          },
          variants: [{ label: "l1", term: { id: `${id}-field-0`, kind: "Var", name: "x" } }],
        },
      };
    case "ascribe":
      return {
        type: "ascribe",
        term: {
          id, kind: "Ascribe",
          term: { id: `${id}-term`, kind: "Var", name: "x" },
          type: { id: `${id}-type`, kind: "TyIdentifier", name: "T" },
        },
      };
    case "tupleProjection":
      return {
        type: "tupleProjection",
        term: {
          id, kind: "TupleProjection",
          tuple: { id: `${id}-tuple`, kind: "Var", name: "t" },
          index: 1,
        },
      };
    case "recordProjection":
      return {
        type: "recordProjection",
        term: {
          id, kind: "RecordProjection",
          term: { id: `${id}-term`, kind: "Var", name: "r" },
          label: "l",
        },
      };
    case "record":
      return {
        type: "record",
        term: {
          id, kind: "Record",
          fields: [{ label: "l1", term: { id: `${id}-field-0`, kind: "Var", name: "x" } }],
        },
      };
    case "sequencing":
      return {
        type: "sequencing",
        term: {
          id, kind: "Sequencing",
          first: { id: `${id}-first`, kind: "Lit", value: "unit" },
          second: { id: `${id}-second`, kind: "Var", name: "x" },
        },
      };
    case "let":
      return {
        type: "let",
        term: {
          id, kind: "Let", name: "x",
          value: { id: `${id}-value`, kind: "Lit", value: "0" },
          body: { id: `${id}-body`, kind: "Var", name: "x" },
        },
      };
    case "binOp":
      return {
        type: "binOp",
        term: {
          id, kind: "BinOp", operator: "+",
          left: { id: `${id}-leftOperand`, kind: "Lit", value: "1" },
          right: { id: `${id}-rightOperand`, kind: "Lit", value: "1" },
        },
      };
    case "fix":
      return {
        type: "fix",
        term: {
          id, kind: "Fix",
          term: {
            id: `${id}-term`, kind: "Abs", param: "f",
            paramType: { id: `${id}-paramType`, kind: "TyIdentifier", name: "T" },
            body: { id: `${id}-body`, kind: "Var", name: "f" },
          },
        },
      };
    case "tuple":
      return {
        type: "tuple",
        term: {
          id, kind: "Tuple",
          elements: [{ id: `${id}-el-0`, kind: "Var", name: "x" }],
        },
      };
    case "dummyAbstraction":
      return {
        type: "dummyAbstraction",
        term: {
          id, kind: "DummyAbstraction",
          paramType: { id: `${id}-paramType`, kind: "TyIdentifier", name: "T" },
          body: { id: `${id}-body`, kind: "Var", name: "x" },
        },
      };
    case "typeAbs":
      return {
        type: "typeAbs",
        term: {
          id, kind: "TypeAbs", typeParam: "X",
          body: { id: `${id}-body`, kind: "Var", name: "x" },
        },
      };
    case "typeApp":
      return {
        type: "typeApp",
        term: {
          id, kind: "TypeApp",
          term: { id: `${id}-term`, kind: "Var", name: "f" },
          typeArg: { id: `${id}-typeArg`, kind: "TyIdentifier", name: "T" },
        },
      };
    case "sumType":
      return {
        type: "type",
        term: {
          id, kind: "SumType",
          left: { id: `${id}-left`, kind: "TyIdentifier", name: "A" },
          right: { id: `${id}-right`, kind: "TyIdentifier", name: "B" },
        },
      };
    case "tupleType":
      return {
        type: "type",
        term: {
          id, kind: "TupleType",
          elements: [{ id: `${id}-el-0`, kind: "TyIdentifier", name: "A" }],
        },
      };
    case "variantType":
      return {
        type: "type",
        term: {
          id, kind: "VariantType",
          variants: [{ label: "l1", type: { id: `${id}-field-0`, kind: "TyIdentifier", name: "T" } }],
        },
      };
    case "recordType":
      return {
        type: "type",
        term: {
          id, kind: "RecordType",
          fields: [{ label: "l1", type: { id: `${id}-field-0`, kind: "TyIdentifier", name: "T" } }],
        },
      };
    case "forallType":
      return {
        type: "type",
        term: {
          id, kind: "TyForall", typeVariable: "X",
          type: { id: `${id}-type`, kind: "TyIdentifier", name: "X" },
        },
      };
    case "typeConstructorAbs":
      return {
        type: "type",
        term: {
          id, kind: "TyConstructorAbs", typeParam: "X",
          paramKind: { id: `${id}-kind`, kind: "StarKind" },
          body: { id: `${id}-body`, kind: "TyIdentifier", name: "X" },
        },
      };
    case "typeConstructorApp":
      return {
        type: "type",
        term: {
          id, kind: "TyConstructorApp",
          func: { id: `${id}-func`, kind: "TyIdentifier", name: "F" },
          arg: { id: `${id}-arg`, kind: "TyIdentifier", name: "A" },
        },
      };
    case "nil":
      return {
        type: "nil",
        term: {
          id, kind: "Nil",
          type: { id: `${id}-type`, kind: "TyIdentifier", name: "T" },
        },
      };
    case "cons":
      return {
        type: "cons",
        term: {
          id, kind: "Cons",
          type: { id: `${id}-type`, kind: "TyIdentifier", name: "T" },
          head: { id: `${id}-head`, kind: "Var", name: "x" },
          tail: { id: `${id}-tail`, kind: "Nil", type: { id: `${id}-tail-type`, kind: "TyIdentifier", name: "T" } },
        },
      };
    case "isNil":
      return {
        type: "isNil",
        term: {
          id, kind: "IsNil",
          type: { id: `${id}-type`, kind: "TyIdentifier", name: "T" },
          term: { id: `${id}-term`, kind: "Var", name: "xs" },
        },
      };
    case "headOp":
      return {
        type: "headOp",
        term: {
          id, kind: "Head",
          type: { id: `${id}-type`, kind: "TyIdentifier", name: "T" },
          term: { id: `${id}-term`, kind: "Var", name: "xs" },
        },
      };
    case "tailOp":
      return {
        type: "tailOp",
        term: {
          id, kind: "Tail",
          type: { id: `${id}-type`, kind: "TyIdentifier", name: "T" },
          term: { id: `${id}-term`, kind: "Var", name: "xs" },
        },
      };
    case "typePi":
      return {
        type: "type",
        term: {
          id, kind: "TyPi", paramVar: "x",
          paramType: { id: `${id}-paramType`, kind: "TyIdentifier", name: "A" },
          body: { id: `${id}-body`, kind: "TyIdentifier", name: "B" },
        },
      };
    case "typeIndexApp":
      return {
        type: "type",
        term: {
          id, kind: "TyIndexApp",
          func: { id: `${id}-func`, kind: "TyIdentifier", name: "F" },
          arg: { id: `${id}-arg`, kind: "Var", name: "n" },
        },
      };
    case "kindStar":
      return {
        type: "kind",
        term: { id, kind: "StarKind" },
      };
    case "kindArrow":
      return {
        type: "kind",
        term: {
          id, kind: "KindArrow",
          from: { id: `${id}-from`, kind: "StarKind" },
          to: { id: `${id}-to`, kind: "StarKind" },
        },
      };
    case "listType":
      return {
        type: "type",
        term: {
          id, kind: "ListType",
          elementType: { id: `${id}-elementType`, kind: "TyIdentifier", name: "T" },
        },
      };
    case "recursiveType":
      return {
        type: "type",
        term: {
          id, kind: "RecursiveType", typeVariable: "X",
          type: { id: `${id}-type`, kind: "TyIdentifier", name: "X" },
        },
      };
    case "fold":
      return {
        type: "fold",
        term: {
          id, kind: "Fold",
          type: {
            id: `${id}-type`, kind: "RecursiveType", typeVariable: "X",
            type: { id: `${id}-type-body`, kind: "TyIdentifier", name: "X" },
          },
          term: { id: `${id}-term`, kind: "Var", name: "x" },
        },
      };
    case "unfold":
      return {
        type: "unfold",
        term: {
          id, kind: "Unfold",
          type: {
            id: `${id}-type`, kind: "RecursiveType", typeVariable: "X",
            type: { id: `${id}-type-body`, kind: "TyIdentifier", name: "X" },
          },
          term: { id: `${id}-term`, kind: "Var", name: "x" },
        },
      };
    default:
      return null;
  }
}

// Must run under ReactFlowProvider (required for useReactFlow).
export const AstEditor = forwardRef<AstEditorHandle, AstProps>(function AstEditor({
  setAST,
  graph,
  setGraph,
  allowedTypes,
  compactToolbar = false,
  viewStyle = "cards",
  onViewStyleChange,
}, ref) {
  const lecture = viewStyle === "lecture";
  const {t} = useTranslation();
  const rf = useReactFlow();
  const {resolvedTheme} = useTheme();
  const wrapperRef = useRef<HTMLDivElement>(null);

  const [fitToken, setFitToken] = useState(0);
  const requestFitView = useCallback(() => setFitToken((t) => t + 1), []);
  useFitViewOnChange(fitToken);
  // After a view switch the nodes keep their ids and old measured sizes until they re-render, so fit a moment later.
  useEffect(() => {
    const timer = window.setTimeout(requestFitView, 150);
    return () => window.clearTimeout(timer);
  }, [viewStyle, requestFitView]);


  const [newNodeType_] = useState<string>("variable");
  const pendingAstRef = useRef<Program | null>(null);

  // The slot the add menu fills: from a "+" (placed automatically) or a connector dropped on empty canvas (placed there).
  const [connectDraft, setConnectDraft] = useState<null | {
    source: string;
    sourceHandle: string;
    kind: AddOnDropKind;
    clientX: number;
    clientY: number;
    dropped?: boolean;
  }>(null);

  const [dropPopupPos, setDropPopupPos] = useState<null | { x: number; y: number }>(null);

  const [addOnDropSearch, setAddOnDropSearch] = useState("");

  // The add menu is drawn at page level, at the click, so no panel around the canvas can clip or cover it.
  const menuPosition = useCallback((clientX: number, clientY: number) => ({x: clientX, y: clientY}), []);
  const menuRef = useRef<HTMLDivElement>(null);
  const [menuPlacement, setMenuPlacement] = useState<{left: number; top: number} | null>(null);

  // The node "insert above" puts a new parent over; the menu then lists parent types.
  const [wrapTarget, setWrapTarget] = useState<string | null>(null);

  const closeMenu = useCallback(() => {
    setConnectDraft(null);
    setWrapTarget(null);
    setDropPopupPos(null);
    setAddOnDropSearch("");
  }, []);

  const openWrapMenu = useCallback((nodeId: string, clientX: number, clientY: number) => {
    setConnectDraft(null);
    setWrapTarget(nodeId);
    setAddOnDropSearch("");
    setDropPopupPos(menuPosition(clientX, clientY));
  }, [menuPosition]);

  // Set further down; the node toolbars only call it on click.
  const deleteNodeRef = useRef<(nodeId: string) => void>(() => {});

  const displayGraph = useMemo(() => {
    const view = lecture ? toEditableLectureView(graph, true) : graph;
    return {
      ...view,
      nodes: view.nodes.map((node) => {
        if (node.hidden || (node.type as string) === SLOT_NODE_TYPE || (node.data as any)?.nested) return node;
        const onDelete = node.type === "program" ? undefined : () => deleteNodeRef.current(node.id);
        const onWrap = NON_TERM_NODE_TYPES.has(node.type as string) ? undefined : (x: number, y: number) => openWrapMenu(node.id, x, y);
        return {...node, data: {...node.data, onWrap, onDelete}};
      }),
    };
  }, [graph, lecture, openWrapMenu]);

  // A "+" on an empty slot: the add menu for exactly that slot.
  const openSlotMenu = useCallback((parentId: string, slot: string, clientX: number, clientY: number) => {
    const parent = rf.getNodes().find((n) => n.id === parentId);
    const kind = expectedChildKind((parent?.data as any)?.term?.kind, slot);
    if (!kind) return;
    setAddOnDropSearch("");
    setWrapTarget(null);
    setConnectDraft({source: parentId, sourceHandle: slot, kind, clientX, clientY});
    setDropPopupPos(menuPosition(clientX, clientY));
  }, [rf, menuPosition]);

  const [nodeCtxMenu, setNodeCtxMenu] = useState<null | { x: number; y: number; nodeId: string }>(null);

  // Refs, not state, so undo/redo pushes don't trigger re-renders.
  const undoStackRef = useRef<AstFlowGraph[]>([]);
  const redoStackRef = useRef<AstFlowGraph[]>([]);

  const snapshotHistory = useCallback((current: AstFlowGraph) => {
    undoStackRef.current = [...undoStackRef.current, current].slice(-50);
    redoStackRef.current = [];
  }, []);

  const undo = useCallback(() => {
    if (undoStackRef.current.length === 0) return;
    const snapshot = undoStackRef.current.pop()!;
    redoStackRef.current = [...redoStackRef.current, graph].slice(-50);
    setGraph(snapshot);
  }, [graph, setGraph]);

  const redo = useCallback(() => {
    if (redoStackRef.current.length === 0) return;
    const snapshot = redoStackRef.current.pop()!;
    undoStackRef.current = [...undoStackRef.current, graph].slice(-50);
    setGraph(snapshot);
  }, [graph, setGraph]);

  useEffect(() => {
    pendingAstRef.current = graphToAst(graph);
  }, [graph]);

  useEffect(() => {
    if (!pendingAstRef.current) return;
    setAST(pendingAstRef.current);
    pendingAstRef.current = null;
  }, [graph, setAST]);

  const onNodesChange = useCallback(
    (changes: any) => {
      // Lecture positions come from the tree layout; the card positions stay untouched underneath.
      const applied = lecture ? changes.filter((change: any) => change.type !== "position") : changes;
      setGraph((prevGraph) => ({
        ...prevGraph,
        nodes: applyNodeChanges(applied, prevGraph.nodes),
      }));
    },
    [lecture],
  );

  const onEdgesChange = useCallback(
    (changes: any) => {
      setGraph((prevGraph) => ({
        ...prevGraph,
        edges: applyEdgeChanges(changes, prevGraph.edges),
      }));
    },
    [],
  );

  const validateConnection = useCallback((params: Connection, nodes: Node[]): boolean => {
    const sourceNode = nodes.find((n) => n.id === params.source);
    const targetNode = nodes.find((n) => n.id === params.target);
    if (!sourceNode || !targetNode || !params.sourceHandle) return false;

    const sourceKind = (sourceNode.data as any)?.term?.kind as string | undefined;
    const targetKind = (targetNode.data as any)?.term?.kind as string | undefined;

    const isDecl = (k?: string) => k === "VarDecl" || k === "FunDecl";
    const isType = (k?: string) => !!k && TYPE_SOURCE_KINDS.has(k);
    const isKindNode = (k?: string) => k === "StarKind" || k === "KindArrow";
    const isTerm = (k?: string) =>
      !!k && !isDecl(k) && !isType(k) && !isKindNode(k) && k !== "Program";

    const expected = expectedChildKind(sourceKind, params.sourceHandle);
    if (!expected) return false;

    if (expected === "decl") return isDecl(targetKind);
    if (expected === "type") return isType(targetKind);
    if (expected === "kind") return isKindNode(targetKind);
    if (expected === "kindOrType") return isKindNode(targetKind) || isType(targetKind);
    return isTerm(targetKind);
  }, []);

  const isValidConnection = useCallback((params: Edge | Connection): boolean => {
    return validateConnection(params as Connection, rf.getNodes());
  }, [rf, validateConnection]);

  const onConnect = useCallback(
    (params: Connection) => {
      if (!validateConnection(params, rf.getNodes())) return;
      snapshotHistory(graph);
      const label = params.sourceHandle ? HANDLE_LABELS[params.sourceHandle] : undefined;
      setGraph((prevGraph) => {
        if (!validateConnection(params, prevGraph.nodes)) return prevGraph;

        const isGlobalHandle = params.sourceHandle === "global-decl";
        const nextEdges = isGlobalHandle
          ? prevGraph.edges
          : prevGraph.edges.filter(
              (e) => !(e.source === params.source && e.sourceHandle === params.sourceHandle),
            );

        const withNew = addEdge({ ...params, label }, nextEdges);
        const nextGraph = { ...prevGraph, edges: withNew };
        pendingAstRef.current = graphToAst(nextGraph);
        return nextGraph;
      });
    },
    [graph, rf, snapshotHistory, validateConnection],
  );

  // Typing into one node's field within a second is one undo step, not one per keystroke.
  const lastFieldEditRef = useRef<{nodeId: string; at: number} | null>(null);
  const updateNodeTerm = useCallback((nodeId: string, patch: any) => {
    const now = Date.now();
    const last = lastFieldEditRef.current;
    const continuing = last !== null && last.nodeId === nodeId && now - last.at < 1000;
    lastFieldEditRef.current = {nodeId, at: now};
    setGraph((prevGraph) => {
      if (!continuing) snapshotHistory(prevGraph);
      const nextNodes = prevGraph.nodes.map((n) => {
        if (n.id !== nodeId) return n;
        return {
          ...n,
          data: {
            ...n.data,
            term: {
              ...(n.data as any).term,
              ...patch,
            },
          },
        };
      });

      const nextGraph = { ...prevGraph, nodes: nextNodes };
      pendingAstRef.current = graphToAst(nextGraph);
      return nextGraph;
    });
  }, [snapshotHistory]);

  useEffect(() => {
    const needsPatch = graph.nodes.some((n: any) => n.data?.editable && typeof (n.data as any).onChange !== "function");
    if (!needsPatch) return;

    setGraph((prev) => ({
      ...prev,
      nodes: prev.nodes.map((n: any) => {
        if (n.data?.editable && typeof (n.data as any).onChange !== "function") {
          return {
            ...n,
            data: {
              ...n.data,
              onChange: (patch: any) => updateNodeTerm(n.id, patch),
            },
          };
        }
        return n;
      }),
    }));
  }, [graph.nodes, setGraph, updateNodeTerm]);

  // A fresh node of a palette type, wired for editing.
  const buildNode = useCallback((nodeType: string, id: string, position: {x: number; y: number}): AstFlowGraph["nodes"][number] => {
    const make = (): any => {
      if (nodeType === "program") {
        return {
          id, type: "program", position,
          data: {
            term: { id, kind: "Program", globals: [] },
            editable: true,
            onChange: (patch: any) => updateNodeTerm(id, patch),
          },
        };
      }
      if (nodeType === "funDecl") {
        return {
          id, type: "funDecl", position,
          data: {
            term: {
              id, kind: "FunDecl", name: "f",
              type: { id: `${id}-type`, kind: "TyIdentifier", name: "T" },
              value: { id: `${id}-value`, kind: "Var", name: "x" },
            },
            editable: true,
            onChange: (patch: any) => updateNodeTerm(id, patch),
          },
        };
      }
      if (nodeType === "varDecl") {
        return {
          id, type: "varDecl", position,
          data: {
            term: {
              id, kind: "VarDecl", name: "x",
              type: { id: `${id}-type`, kind: "TyIdentifier", name: "T" },
              value: { id: `${id}-value`, kind: "Var", name: "x" },
            },
            editable: true,
            onChange: (patch: any) => updateNodeTerm(id, patch),
          },
        };
      }
      if (nodeType === "typeAliasDecl") {
        return {
          id, type: "typeAliasDecl", position,
          data: {
            term: {
              id, kind: "TypeAliasDecl", name: "MyType",
              type: { id: `${id}-type`, kind: "TyIdentifier", name: "T" },
            },
            editable: true,
            onChange: (patch: any) => updateNodeTerm(id, patch),
          },
        };
      }
      if (nodeType === "abstraction") {
        return {
          id, type: "abstraction", position,
          data: {
            term: {
              id, kind: "Abs", param: "x",
              paramType: { id: `${id}-paramType`, kind: "TyIdentifier", name: "T" },
              body: { id: `${id}-body`, kind: "Var", name: "x" },
              type: { id: `${id}-type`, kind: "TyIdentifier", name: "T" },
            },
            editable: true,
            onChange: (patch: any) => updateNodeTerm(id, patch),
          },
        };
      }
      if (nodeType === "application") {
        return {
          id, type: "application", position,
          data: {
            term: {
              id, kind: "App",
              func: { id: `${id}-func`, kind: "Var", name: "f" },
              arg: { id: `${id}-arg`, kind: "Var", name: "x" },
            },
            editable: true,
            onChange: (patch: any) => updateNodeTerm(id, patch),
          },
        };
      }
      if (nodeType === "literal") {
        return {
          id, type: "literal", position,
          data: {
            term: { id, kind: "Lit", value: 0 },
            editable: true,
            onChange: (patch: any) => updateNodeTerm(id, patch),
          },
        };
      }
      if (nodeType === "typeVar") {
        return {
          id, type: "type", position,
          data: {
            term: { id, kind: "TyIdentifier", name: "T" },
            editable: true,
            onChange: (patch: any) => updateNodeTerm(id, patch),
          },
        };
      }
      if (nodeType === "typeArrow") {
        return {
          id, type: "type", position,
          data: {
            term: {
              id, kind: "TyArrow",
              from: { id: `${id}-from`, kind: "TyIdentifier", name: "A" },
              to: { id: `${id}-to`, kind: "TyIdentifier", name: "B" },
            },
            editable: true,
            onChange: (patch: any) => updateNodeTerm(id, patch),
          },
        };
      }
      const skeleton = makeDefaultTermNode(nodeType, id);
      if (skeleton) {
        return {
          id, type: skeleton.type, position,
          data: { term: skeleton.term, editable: true, onChange: (patch: any) => updateNodeTerm(id, patch) },
        };
      }

      return {
        id, type: "variable", position,
        data: {
          term: { id, kind: "Var", name: "x" },
          editable: true,
          onChange: (patch: any) => updateNodeTerm(id, patch),
        },
      };
    };
    return make();
  }, [updateNodeTerm]);

  const addStandaloneNode = useCallback((nodeType?: string) => {
    let newNodeType = newNodeType_;
    if (nodeType) {
      newNodeType = nodeType as typeof newNodeType_;
    }

    // There is exactly one program root per graph — never a second one.
    if (newNodeType === "program" && graph.nodes.some((n) => n.type === "program")) return;

    const id = `manual-${newNodeType}-${Date.now()}`;
    const wrapperRect = wrapperRef.current?.getBoundingClientRect();
    const viewportCenter = wrapperRect
      ? rf.screenToFlowPosition({x: wrapperRect.left + wrapperRect.width / 2, y: wrapperRect.top + wrapperRect.height / 2})
      : {x: 0, y: 0};
    // Cascade successive additions a bit so they don't stack exactly on top of each other,
    // wrapping around instead of drifting arbitrarily far from the visible viewport.
    const cascade = (graph.nodes.length % 8) * 24;
    const position = {x: viewportCenter.x - 80 + cascade, y: viewportCenter.y - 40 + cascade};


    snapshotHistory(graph);
    setGraph((prevGraph) => ({
      ...prevGraph,
      nodes: [...prevGraph.nodes, buildNode(newNodeType, id, position)],
    }));
  }, [graph, newNodeType_, rf, setGraph, snapshotHistory, buildNode]);

  useImperativeHandle(ref, () => ({addStandaloneNode, requestFitView}), [addStandaloneNode, requestFitView]);

  const autoLayout = useCallback(() => {
    snapshotHistory(graph);
    setGraph((prev) => layoutCardTrees(prev.nodes, prev.edges));
  }, [graph, setGraph, snapshotHistory]);

  const [selectedNodeIds, setSelectedNodeIds] = useState<string[]>([]);
  const [selectedEdgeIds, setSelectedEdgeIds] = useState<string[]>([]);
  const clipboardRef = useRef<Array<{ node: Node; edges: Edge[] }> | null>(null);

  const deleteSelection = useCallback(() => {
    if (selectedNodeIds.length === 0 && selectedEdgeIds.length === 0) return;
    snapshotHistory(graph);
    setGraph((prev) => {
      // The program root is never deletable, even as part of a multi-select.
      const deletableIds = selectedNodeIds.filter((id) => prev.nodes.find((n) => n.id === id)?.type !== "program");
      const remainingNodes = prev.nodes.filter((n) => !deletableIds.includes(n.id));
      const remainingEdges = prev.edges.filter((e) => {
        if (selectedEdgeIds.includes(e.id)) return false;
        if (deletableIds.includes(e.source) || deletableIds.includes(e.target)) return false;
        return true;
      });
      return { ...prev, nodes: remainingNodes, edges: remainingEdges };
    });
  }, [graph, selectedEdgeIds, selectedNodeIds, snapshotHistory]);

  const deleteNode = useCallback((nodeId: string) => {
    if (graph.nodes.find((n) => n.id === nodeId)?.type === "program") return;
    snapshotHistory(graph);
    setGraph((prev) => ({
      ...prev,
      nodes: prev.nodes.filter((n) => n.id !== nodeId),
      edges: prev.edges.filter((e) => e.source !== nodeId && e.target !== nodeId),
    }));
  }, [graph, setGraph, snapshotHistory]);
  useEffect(() => {
    deleteNodeRef.current = deleteNode;
  }, [deleteNode]);

  const duplicateNode = useCallback((nodeId: string) => {
    snapshotHistory(graph);
    setGraph((prev) => {
      const original = prev.nodes.find((n) => n.id === nodeId);
      // Never a second program root — it's the one node that isn't duplicable.
      if (!original || original.type === "program") return prev;
      const newId = `${nodeId}-copy-${Date.now()}`;
      const newNode = {
        ...original,
        id: newId,
        position: { x: original.position.x + 40, y: original.position.y + 40 },
        selected: false,
        data: {
          ...(original.data as any),
          term: { ...(original.data as any)?.term, id: newId },
          onChange: (patch: any) => updateNodeTerm(newId, patch),
        },
      } as any;
      return { ...prev, nodes: [...prev.nodes, newNode] };
    });
  }, [graph, setGraph, snapshotHistory, updateNodeTerm]);

  const selectAll = useCallback(() => {
    setGraph((prev) => ({
      ...prev,
      nodes: prev.nodes.map((n) => ({ ...n, selected: true })),
      edges: prev.edges.map((e) => ({ ...e, selected: true })),
    }));
  }, [setGraph]);

  const clearSelection = useCallback(() => {
    setGraph((prev) => {
      if (!prev.nodes.some((n) => n.selected) && !prev.edges.some((e) => e.selected)) return prev;
      return {
        ...prev,
        nodes: prev.nodes.map((n) => (n.selected ? { ...n, selected: false } : n)),
        edges: prev.edges.map((e) => (e.selected ? { ...e, selected: false } : e)),
      };
    });
  }, [setGraph]);

  const clearAll = useCallback(() => {
    snapshotHistory(graph);
    setGraph((prev) => {
      // Reset the program root instead of removing it — it always stays.
      const programNode = prev.nodes.find((n) => n.type === "program");
      if (!programNode) return { nodes: [], edges: [] };
      const resetProgram = {
        ...programNode,
        data: { ...(programNode.data as any), term: { id: programNode.id, kind: "Program", globals: [] } },
      } as AstFlowGraph["nodes"][number];
      return { nodes: [resetProgram], edges: [] };
    });
  }, [graph, setGraph, snapshotHistory]);

  function offsetPosition(pos: { x: number; y: number }, dx: number, dy: number) {
    return { x: pos.x + dx, y: pos.y + dy };
  }

  const copySelection = useCallback(() => {
    setGraph((prev) => {
      const nodes = prev.nodes.filter((n) => selectedNodeIds.includes(n.id));
      if (nodes.length === 0) return prev;

      const edges = prev.edges.filter(
        (e) => selectedNodeIds.includes(e.source) && selectedNodeIds.includes(e.target),
      );

      clipboardRef.current = nodes.map((node) => ({
        node,
        edges: edges.filter((e) => e.source === node.id || e.target === node.id),
      }));

      return prev;
    });
  }, [selectedNodeIds]);

  const pasteSelection = useCallback(() => {
    // Never paste a copied program root — there's only ever one.
    const clip = clipboardRef.current?.filter(({node}) => node.type !== "program");
    if (!clip || clip.length === 0) return;

    snapshotHistory(graph);
    setGraph((prev) => {
      const idMap = new Map<string, string>();
      const now = Date.now();

      const newNodes: Node[] = clip.map(({ node }, idx) => {
        const newId = `${node.id}-copy-${now}-${idx}`;
        idMap.set(node.id, newId);
        return {
          ...node,
          id: newId,
          position: offsetPosition(node.position, 40, 40),
          selected: false,
          data: {
            ...(node.data as any),
            term: { ...(node.data as any)?.term, id: newId },
          },
        } as any;
      });

      const clipNodeIds = new Set(clip.map((c) => c.node.id));
      const edgesToCopy = prev.edges.filter(
        (e) => clipNodeIds.has(e.source) && clipNodeIds.has(e.target),
      );

      const pastedEdges: Edge[] = edgesToCopy.map((e, idx) => ({
        ...e,
        id: `${e.id}-copy-${now}-${idx}`,
        source: idMap.get(e.source)!,
        target: idMap.get(e.target)!,
        selected: false,
      }));

      return {
        ...prev,
        nodes: [...prev.nodes, ...(newNodes as any)],
        edges: [...prev.edges, ...(pastedEdges as any)],
      };
    });
    requestFitView();
  }, [graph, snapshotHistory, requestFitView]);

  const onEditorKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      const target = event.target as HTMLElement;

      const isEditingText =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target.isContentEditable ||
        target.getAttribute("role") === "combobox";

      if (isEditingText) return;

      const modifier = event.ctrlKey || event.metaKey;
      const key = event.key.toLowerCase();

      if (event.key === "Escape") {
        clearSelection();
        setNodeCtxMenu(null);
        setConnectDraft(null);
        setDropPopupPos(null);
        return;
      }

      if (event.key === "Delete" || event.key === "Backspace") {
        event.preventDefault();
        deleteSelection();
        return;
      }

      if (modifier && key === "z" && !event.shiftKey) {
        event.preventDefault();
        undo();
        return;
      }

      if (modifier && (key === "y" || (key === "z" && event.shiftKey))) {
        event.preventDefault();
        redo();
        return;
      }

      if (modifier && key === "a") {
        event.preventDefault();
        selectAll();
        return;
      }

      if (modifier && key === "c") {
        event.preventDefault();
        copySelection();
        return;
      }

      if (modifier && key === "v") {
        event.preventDefault();
        pasteSelection();
      }
    },
    [clearSelection, copySelection, deleteSelection, pasteSelection, redo, selectAll, undo],
  );

  const onNodesDelete = useCallback((deleted: Node[]) => {
    const ids = new Set(deleted.filter((n) => n.type !== "program").map((n) => n.id));
    setGraph((prev) => ({
      ...prev,
      nodes: prev.nodes.filter((n) => !ids.has(n.id)),
      edges: prev.edges.filter((e) => !ids.has(e.source) && !ids.has(e.target)),
    }));
  }, []);

  const onEdgesDelete = useCallback((deleted: Edge[]) => {
    const ids = new Set(deleted.map((e) => e.id));
    setGraph((prev) => ({
      ...prev,
      edges: prev.edges.filter((e) => !ids.has(e.id)),
    }));
  }, []);

  const onSelectionChange = useCallback((params: { nodes?: Node[]; edges?: Edge[] }) => {
    setSelectedNodeIds((params.nodes ?? []).map((n) => n.id));
    setSelectedEdgeIds((params.edges ?? []).map((e) => e.id));
  }, []);

  const onNodeContextMenu = useCallback((event: React.MouseEvent, node: Node) => {
    event.preventDefault();
    const rect = wrapperRef.current?.getBoundingClientRect();
    if (!rect) return;
    setNodeCtxMenu({
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
      nodeId: node.id,
    });
  }, []);

  const onPaneClick = useCallback(() => {
    setNodeCtxMenu(null);
    closeMenu();
  }, [closeMenu]);

  const onNodeClick = useCallback((event: React.MouseEvent, node: Node) => {
    if (node.type !== SLOT_NODE_TYPE) return;
    const {parentId, slot} = node.data as {parentId: string; slot: string};
    openSlotMenu(parentId, slot, event.clientX, event.clientY);
  }, [openSlotMenu]);

  const onConnectStart: OnConnectStart = useCallback((_, params) => {
    if (!params.nodeId || !params.handleId) return;
    const sourceNode = rf.getNodes().find((n) => n.id === params.nodeId);
    const sourceKind = (sourceNode?.data as any)?.term?.kind as string | undefined;
    const handleKind = expectedChildKind(sourceKind, params.handleId);
    if (!handleKind) return;

    setConnectDraft({
      source: params.nodeId,
      sourceHandle: params.handleId,
      kind: handleKind,
      clientX: 0,
      clientY: 0,
    });
  }, [rf]);

  const onConnectEnd: OnConnectEnd = useCallback((event) => {
    if (!connectDraft) return;

    const targetIsPane = (event.target as HTMLElement | null)?.classList?.contains("react-flow__pane");
    if (!targetIsPane) {
      closeMenu();
      return;
    }

    const e = event as MouseEvent;
    setConnectDraft((prev) => (prev ? {...prev, clientX: e.clientX, clientY: e.clientY, dropped: true} : prev));
    setDropPopupPos(menuPosition(e.clientX, e.clientY));
  }, [connectDraft, closeMenu, menuPosition]);

  const showAddOnDrop = Boolean((connectDraft || wrapTarget) && dropPopupPos);

  // "Insert above": the new node takes the target's place under its parent, the target becomes its first child.
  const commitWrap = useCallback((choice: string) => {
    const target = graph.nodes.find((n) => n.id === wrapTarget);
    if (!target) return closeMenu();
    const id = `wrap-${choice}-${Date.now()}`;
    const node = buildNode(choice, id, target.position);
    const slot = emptyTermSlots(id, (node.data as any)?.term, [])[0];
    if (!slot) return closeMenu();
    snapshotHistory(graph);
    setGraph((prev) => {
      const incoming = prev.edges.find((e) => e.target === target.id);
      let edges = prev.edges.filter((e) => e !== incoming);
      const link = (source: string, sourceHandle: string | null | undefined, to: string, label: Edge["label"]) => {
        const connection: Connection = {source, sourceHandle: sourceHandle ?? null, target: to, targetHandle: null};
        edges = addEdge({...connection, label}, edges);
      };
      if (incoming) link(incoming.source, incoming.sourceHandle, id, incoming.label);
      link(id, slot, target.id, HANDLE_LABELS[slot]);
      const nodes = [...prev.nodes.map((n) => (n.selected ? {...n, selected: false} : n)), {...node, selected: true}];
      const next = {...prev, ...layoutCardTrees(nodes, edges, id)};
      pendingAstRef.current = graphToAst(next);
      return next;
    });
    closeMenu();
  }, [graph, wrapTarget, buildNode, snapshotHistory, setGraph, closeMenu]);

  // Kept inside the window: flipped above or to the left of the click when it doesn't fit.
  useLayoutEffect(() => {
    if (!showAddOnDrop || !dropPopupPos || !menuRef.current) {
      setMenuPlacement(null);
      return;
    }
    const {width, height} = menuRef.current.getBoundingClientRect();
    const margin = 8;
    const left = dropPopupPos.x + margin + width <= window.innerWidth ? dropPopupPos.x + margin : Math.max(margin, dropPopupPos.x - width - margin);
    const top = dropPopupPos.y + margin + height <= window.innerHeight ? dropPopupPos.y + margin : Math.max(margin, dropPopupPos.y - height - margin);
    setMenuPlacement({left, top});
  }, [showAddOnDrop, dropPopupPos]);

  // Focus once placed: the menu is invisible while it is measured, and an invisible field can't take focus.
  useEffect(() => {
    if (menuPlacement) menuRef.current?.querySelector<HTMLElement>("input, button")?.focus();
  }, [menuPlacement]);

  // A click anywhere outside the menu, or Escape, closes it.
  useEffect(() => {
    if (!showAddOnDrop) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as globalThis.Node)) closeMenu();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeMenu();
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [showAddOnDrop, closeMenu]);

  const commitAddNodeOnDrop = useCallback((choice: string) => {
    if (!connectDraft) return;
    const parent = graph.nodes.find((n) => n.id === connectDraft.source);
    // A dropped connector puts the node where it was dropped; a "+" re-lays out the parent's tree top-down.
    const placeByLayout = !connectDraft.dropped && !!parent;
    const position = placeByLayout
      ? {x: parent.position.x, y: parent.position.y + (parent.measured?.height ?? 200) + 80}
      : rf.screenToFlowPosition({x: connectDraft.clientX, y: connectDraft.clientY});
    const id = `drop-${choice}-${Date.now()}`;
    const node = buildNode(choice, id, position);
    const connection: Connection = {source: connectDraft.source, sourceHandle: connectDraft.sourceHandle, target: id, targetHandle: null};
    const label = HANDLE_LABELS[connectDraft.sourceHandle];

    snapshotHistory(graph);
    setGraph((prev) => {
      const added = {...prev, nodes: [...prev.nodes, node], edges: addEdge({...connection, label}, prev.edges)};
      const next = placeByLayout ? {...added, ...layoutCardTrees(added.nodes, added.edges, connectDraft.source)} : added;
      pendingAstRef.current = graphToAst(next);
      return next;
    });
    closeMenu();
  }, [connectDraft, graph, rf, setGraph, snapshotHistory, buildNode, closeMenu]);

  return (
    <div
      ref={wrapperRef}
      style={{ width: '100%', height: '100%' }}
      className="relative"
      onKeyDown={onEditorKeyDown}
    >
      {/* Add menu: a "+" on an empty slot, or a connector dropped on empty canvas */}
      {showAddOnDrop && dropPopupPos && createPortal(
        <div
          ref={menuRef}
          className="fixed z-[100] w-60 rounded-md border bg-popover p-2 text-popover-foreground shadow-md"
          style={menuPlacement ?? {left: dropPopupPos.x + 8, top: dropPopupPos.y + 8, visibility: "hidden"}}
        >
          <div className="mb-1.5 text-xs text-muted-foreground">{t(wrapTarget ? "astEditor.wrapAbove" : "astEditor.insertNode")}</div>
          {(() => {
            const options = (wrapTarget ? TERM_NODE_TYPES.filter(hasChildSlot) : connectDraft ? VALID_NODE_TYPES_BY_KIND[connectDraft.kind] : [])
              .filter((type) => !allowedTypes || allowedTypes.includes(type));
            const describe = (type: string) => {
              const item = PALETTE_ITEMS.get(type);
              return {label: item?.label ?? type, title: t(`astNodes.items.${type}`, item?.title ?? type)};
            };
            const q = addOnDropSearch.trim().toLowerCase();
            const filtered = q
              ? options.filter((type) => {
                const {label, title} = describe(type);
                return [type, label, title].some((text) => text.toLowerCase().includes(q));
              })
              : options;
            return (
              <>
                {options.length > 8 && (
                  <Input
                    value={addOnDropSearch}
                    onChange={(e) => setAddOnDropSearch(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key !== "Enter" || filtered.length === 0) return;
                      e.preventDefault();
                      if (wrapTarget) commitWrap(filtered[0]); else commitAddNodeOnDrop(filtered[0]);
                    }}
                    placeholder={t("astEditor.searchNodeTypes")}
                    className="mb-1.5 h-8 text-xs"
                  />
                )}
                <div className="max-h-64 space-y-0.5 overflow-y-auto">
                  {filtered.length === 0 && <p className="px-2 py-1.5 text-xs text-muted-foreground">{t("astEditor.noMatchingNodeTypes")}</p>}
                  {filtered.map((type) => {
                    const {label, title} = describe(type);
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => (wrapTarget ? commitWrap(type) : commitAddNodeOnDrop(type))}
                        className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-xs transition-colors hover:bg-accent focus:bg-accent focus:outline-none"
                      >
                        <span className="w-10 shrink-0 rounded border bg-muted/40 px-1 text-center font-mono font-bold">{label}</span>
                        <span className="truncate">{title}</span>
                      </button>
                    );
                  })}
                </div>
              </>
            );
          })()}
          <div className="mt-1.5 flex justify-end">
            <Button size="sm" variant="ghost" onClick={closeMenu}>{t("astEditor.cancel")}</Button>
          </div>
        </div>,
        document.fullscreenElement ?? document.body,
      )}

      {/* Node context menu */}
      {nodeCtxMenu && (
        <div
          className="absolute z-50 min-w-[9rem] rounded-md border bg-popover text-popover-foreground shadow-md py-1"
          style={{ left: nodeCtxMenu.x, top: nodeCtxMenu.y }}
        >
          <button
            className="w-full px-3 py-1.5 text-sm text-left hover:bg-accent hover:text-accent-foreground"
            onClick={() => { duplicateNode(nodeCtxMenu.nodeId); setNodeCtxMenu(null); }}
          >
            {t("astEditor.duplicate")}
          </button>
          <div className="h-px bg-border my-1" />
          <button
            className="w-full px-3 py-1.5 text-sm text-left text-destructive hover:bg-accent"
            onClick={() => { deleteNode(nodeCtxMenu.nodeId); setNodeCtxMenu(null); }}
          >
            {t("astEditor.delete")}
          </button>
        </div>
      )}

      <AddChildContext.Provider value={openSlotMenu}>
      <ReactFlow
        nodes={displayGraph.nodes}
        edges={displayGraph.edges}
        minZoom={0.1}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodesDelete={onNodesDelete}
        onEdgesDelete={onEdgesDelete}
        onSelectionChange={onSelectionChange as any}
        nodeTypes={lecture ? lectureNodeTypes : cardNodeTypes}
        nodesDraggable={!lecture}
        onConnectStart={onConnectStart}
        onConnectEnd={onConnectEnd}
        onConnect={onConnect}
        isValidConnection={isValidConnection}
        onNodeContextMenu={onNodeContextMenu}
        onNodeClick={onNodeClick}
        onPaneClick={onPaneClick}
        nodesConnectable={true}
        deleteKeyCode={null}
        panActivationKeyCode={null}
        selectionMode={SelectionMode.Partial}
        panOnDrag
        colorMode={resolvedTheme === "dark" ? "dark" : "light"}
        defaultEdgeOptions={{
          labelStyle: { fontSize: 10 },
          labelBgPadding: [3, 4] as [number, number],
          labelBgBorderRadius: 3,
          labelBgStyle: { fillOpacity: 0.7 },
        }}
        fitView
      >
        <Panel position="top-right">
          <div className="flex gap-2">
            {onViewStyleChange && <AstStyleToggle style={viewStyle} onChange={onViewStyleChange}/>}
            <Tip label={t("astEditor.undo")}>
              <Button size="icon" variant="secondary" onClick={undo} className="shadow-lg hover:shadow-xl transition-shadow">
                <Undo2 className="h-4 w-4" />
              </Button>
            </Tip>
            <Tip label={t("astEditor.redo")}>
              <Button size="icon" variant="secondary" onClick={redo} className="shadow-lg hover:shadow-xl transition-shadow">
                <Redo2 className="h-4 w-4" />
              </Button>
            </Tip>
            {!lecture && (
              <Tip label={t("astEditor.autoLayout")}>
                <Button size="icon" variant="secondary" onClick={autoLayout} className="shadow-lg hover:shadow-xl transition-shadow">
                  <LayoutGrid className="h-4 w-4" />
                </Button>
              </Tip>
            )}
            <Tip label={t("astEditor.centerView")}>
              <Button size="icon" variant="secondary" onClick={() => rf.fitView()} className="shadow-lg hover:shadow-xl transition-shadow">
                <Crosshair className="h-4 w-4" />
              </Button>
            </Tip>
            {/* A single node deletes from its own toolbar; this is for edges and multi-selections. */}
            {(selectedEdgeIds.length > 0 || selectedNodeIds.length > 1) && (
              <Tip label={t("astEditor.deleteSelection")}>
                <Button size="icon" variant="secondary" onClick={deleteSelection} className="shadow-lg hover:shadow-xl transition-shadow">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </Tip>
            )}
            {!compactToolbar && (
              <>
                <Tip label={t("astEditor.clearAll")}>
                  <Button size="icon" variant="secondary" onClick={clearAll} className="shadow-lg hover:shadow-xl transition-shadow hover:text-destructive">
                    <Eraser className="h-4 w-4" />
                  </Button>
                </Tip>
              </>
            )}
          </div>
        </Panel>
        {!lecture && <Background />}
      </ReactFlow>
      </AddChildContext.Provider>
    </div>
  );
});
