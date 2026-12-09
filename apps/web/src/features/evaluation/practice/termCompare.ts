import type {Term} from "@vladyslav005/tt-core";

const TYPE_KINDS = new Set([
  "TyIdentifier", "TyMetaVar", "TyArrow", "TupleType", "SumType", "VariantType", "RecordType", "ListType",
  "TyForall", "RecursiveType", "TyConstructorAbs", "TyConstructorApp", "TyPi", "TyIndexApp",
]);
const IGNORED_KEYS = new Set(["id", "pos", "type", "paramType"]);

type Rename = Map<string, string>;

export function findTermById(root: unknown, id: string): Term | undefined {
  if (!root || typeof root !== "object") return undefined;
  const node = root as Record<string, unknown>;
  if (typeof node.kind === "string" && node.id === id && !TYPE_KINDS.has(node.kind)) return root as Term;
  for (const value of Object.values(node)) {
    const found = Array.isArray(value)
      ? value.map((v) => findTermById(v, id)).find((f) => f !== undefined)
      : findTermById(value, id);
    if (found) return found;
  }
  return undefined;
}

const extend = (env: Rename, from: string, to: string): Rename => new Map(env).set(from, to);

// succ of a numeral is that numeral's successor written out (a value, not a step): `succ 0` and `1` are the same term.
function numeralValue(node: Record<string, unknown>): number | undefined {
  if (node.kind === "Lit" && typeof node.value === "string" && /^\d+$/.test(node.value)) return Number(node.value);
  if (node.kind === "Succ" && node.term && typeof node.term === "object") {
    const inner = numeralValue(node.term as Record<string, unknown>);
    return inner === undefined ? undefined : inner + 1;
  }
  return undefined;
}

// ignores types and bound-variable names: substitution may rename binders to avoid capture
export function termsAlphaEqual(a: Term, b: Term): boolean {
  return equal(a, b, new Map(), new Map());
}

function equal(a: unknown, b: unknown, ab: Rename, ba: Rename): boolean {
  if (a === b) return true;
  if (typeof a !== typeof b || a === null || b === null || typeof a !== "object") return false;

  if (Array.isArray(a) || Array.isArray(b)) {
    return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => equal(x, b[i], ab, ba));
  }

  const x = a as Record<string, unknown>;
  const y = b as Record<string, unknown>;
  if (typeof x.kind === "string" && TYPE_KINDS.has(x.kind)) return true;
  const nx = numeralValue(x);
  const ny = numeralValue(y);
  if (nx !== undefined || ny !== undefined) return nx === ny;
  if (x.kind !== y.kind) return false;

  switch (x.kind) {
    case "Var": {
      const nx = x.name as string;
      const ny = y.name as string;
      if (ab.has(nx) || ba.has(ny)) return ab.get(nx) === ny && ba.get(ny) === nx;
      return nx === ny;
    }
    case "Abs":
      return equal(x.body, y.body, extend(ab, x.param as string, y.param as string), extend(ba, y.param as string, x.param as string));
    case "Let":
      return equal(x.value, y.value, ab, ba)
        && equal(x.body, y.body, extend(ab, x.name as string, y.name as string), extend(ba, y.name as string, x.name as string));
    case "Case": {
      const xi = x.inl as {variable: string; term: unknown};
      const yi = y.inl as {variable: string; term: unknown};
      const xr = x.inr as {variable: string; term: unknown};
      const yr = y.inr as {variable: string; term: unknown};
      return equal(x.variable, y.variable, ab, ba)
        && equal(xi.term, yi.term, extend(ab, xi.variable, yi.variable), extend(ba, yi.variable, xi.variable))
        && equal(xr.term, yr.term, extend(ab, xr.variable, yr.variable), extend(ba, yr.variable, xr.variable));
    }
    case "VariantCase": {
      const xc = x.cases as {label: string; variable: string; body: unknown}[];
      const yc = y.cases as {label: string; variable: string; body: unknown}[];
      return equal(x.variable, y.variable, ab, ba)
        && xc.length === yc.length
        && xc.every((c, i) => c.label === yc[i].label
          && equal(c.body, yc[i].body, extend(ab, c.variable, yc[i].variable), extend(ba, yc[i].variable, c.variable)));
    }
    default: {
      const keys = new Set([...Object.keys(x), ...Object.keys(y)].filter((k) => !IGNORED_KEYS.has(k)));
      return [...keys].every((k) => equal(x[k], y[k], ab, ba));
    }
  }
}

type Pair = [unknown, unknown, Rename, Rename];

// Sub-term pairs in evaluation order, with binders extended the same way `equal` does.
function childPairs(x: Record<string, unknown>, y: Record<string, unknown>, ab: Rename, ba: Rename): Pair[] | null {
  const bind = (from: string, to: string): [Rename, Rename] => [extend(ab, from, to), extend(ba, to, from)];
  switch (x.kind) {
    case "Var":
    case "Lit":
      return null;
    case "Abs":
      return [[x.body, y.body, ...bind(x.param as string, y.param as string)]];
    case "Let":
      return [[x.value, y.value, ab, ba], [x.body, y.body, ...bind(x.name as string, y.name as string)]];
    default: {
      const keys = [...new Set([...Object.keys(x), ...Object.keys(y)])].filter((k) => !IGNORED_KEYS.has(k) && k !== "kind");
      const pairs: Pair[] = [];
      for (const k of keys) {
        const [vx, vy] = [x[k], y[k]];
        if (Array.isArray(vx) && Array.isArray(vy)) {
          if (vx.length !== vy.length) return null;
          vx.forEach((item, i) => pairs.push([item, vy[i], ab, ba]));
        } else if (typeof vx === "object" && vx !== null) {
          pairs.push([vx, vy, ab, ba]);
        } else if (vx !== vy) {
          return null;
        }
      }
      return pairs;
    }
  }
}

// The innermost sub-term of `written` where it first stops matching `expected`; null when alpha-equal.
export function firstDifference(written: Term, expected: Term): Term | null {
  const walk = (a: unknown, b: unknown, ab: Rename, ba: Rename): unknown => {
    if (equal(a, b, ab, ba)) return null;
    const x = a as Record<string, unknown>;
    const y = b as Record<string, unknown>;
    if (typeof x !== "object" || x === null || typeof y !== "object" || y === null || x.kind !== y.kind) return a;
    const pairs = childPairs(x, y, ab, ba);
    if (!pairs) return a;
    for (const [ca, cb, cab, cba] of pairs) {
      const found = walk(ca, cb, cab, cba);
      if (found) return typeof (found as {kind?: unknown}).kind === "string" && !TYPE_KINDS.has((found as {kind: string}).kind) ? found : a;
    }
    return a;
  };
  return walk(written, expected, new Map(), new Map()) as Term | null;
}

// Replaces one sub-term with a marker variable so the printed term shows ⟦…⟧ around it.
export function markSubterm(root: Term, target: Term, print: (term: Term) => string): string {
  const replace = (node: unknown): unknown => {
    if (node === target) return {kind: "Var", id: "marked", name: `⟦${print(target)}⟧`};
    if (Array.isArray(node)) return node.map(replace);
    if (typeof node !== "object" || node === null) return node;
    return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, k === "pos" ? v : replace(v)]));
  };
  return print(replace(root) as Term);
}

const UNFOLD_ROUNDS = 4;

// Replaces defined names by their definitions (a few rounds, so recursive definitions stay finite).
export function unfoldNames(root: Term, scope: Record<string, Term>): Term {
  let current = root;
  for (let round = 0; round < UNFOLD_ROUNDS; round += 1) {
    let changed = false;
    const walk = (node: unknown, bound: ReadonlySet<string>): unknown => {
      if (typeof node !== "object" || node === null) return node;
      if (Array.isArray(node)) return node.map((item) => walk(item, bound));
      const candidate = node as {kind?: unknown; name?: unknown; param?: unknown};
      if (candidate.kind === "Var" && typeof candidate.name === "string" && !bound.has(candidate.name) && scope[candidate.name]) {
        changed = true;
        return scope[candidate.name];
      }
      const inner = candidate.kind === "Abs" && typeof candidate.param === "string" ? new Set(bound).add(candidate.param) : bound;
      return Object.fromEntries(Object.entries(node).map(([key, value]) => [key, key === "pos" ? value : walk(value, inner)]));
    };
    current = walk(current, new Set()) as Term;
    if (!changed) break;
  }
  return current;
}

// The evaluator replaces a name by its definition as soon as it reaches it; a step that keeps the name is the same step.
export function sameStep(written: Term, option: Term, scope: Record<string, Term>): boolean {
  if (termsAlphaEqual(written, option)) return true;
  return Object.keys(scope).length > 0 && termsAlphaEqual(unfoldNames(written, scope), unfoldNames(option, scope));
}
