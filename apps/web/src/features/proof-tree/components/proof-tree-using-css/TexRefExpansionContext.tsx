import {createContext, useCallback, useContext, useMemo, useState, type ReactNode} from "react";
import {isRefExpanded as resolveRefExpanded, type RefKind} from "@vladyslav005/tt-core";

interface TexRefExpansionValue {
  isExpanded: (key: string) => boolean;
  // A Γ_n/C_n occurrence, which also follows "expand all" for its kind.
  isRefExpanded: (instanceKey: string, registryKey: string) => boolean;
  toggle: (key: string) => void;
  expandAll: ReadonlySet<RefKind>;
  setExpandAll: (kind: RefKind, on: boolean) => void;
  // Snapshot of every currently-expanded key — read by the LaTeX export so
  // it can reproduce exactly what's expanded on screen right now.
  expandedKeys: ReadonlySet<string>;
}

const TexRefExpansionContext = createContext<TexRefExpansionValue | null>(null);

// Tracks which Γ_n/C_n occurrences are expanded, keyed per rendered
// occurrence so other instances of the same label are unaffected.
export function TexRefExpansionProvider({children}: { children: ReactNode }) {
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());
  const [expandAll, setExpandAllState] = useState<ReadonlySet<RefKind>>(new Set());

  const toggle = useCallback((key: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  }, []);

  const setExpandAll = useCallback((kind: RefKind, on: boolean) => {
    setExpandAllState((prev) => {
      const next = new Set(prev);
      if (on) next.add(kind); else next.delete(kind);
      return next;
    });
    // Individual toggles would otherwise invert against the new default; derivation (def:) toggles stay.
    setExpanded((prev) => new Set([...prev].filter((key) => key.startsWith("def:"))));
  }, []);

  const isExpanded = useCallback((key: string) => expanded.has(key), [expanded]);
  const isRefExpanded = useCallback(
    (instanceKey: string, registryKey: string) => resolveRefExpanded(registryKey, instanceKey, expanded, expandAll),
    [expanded, expandAll],
  );

  const value = useMemo(
    () => ({isExpanded, isRefExpanded, toggle, expandAll, setExpandAll, expandedKeys: expanded}),
    [isExpanded, isRefExpanded, toggle, expandAll, setExpandAll, expanded],
  );

  return (
    <TexRefExpansionContext.Provider value={value}>
      {children}
    </TexRefExpansionContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTexRefExpansion(): TexRefExpansionValue {
  const ctx = useContext(TexRefExpansionContext);
  if (!ctx) {
    throw new Error("useTexRefExpansion must be used within a TexRefExpansionProvider");
  }
  return ctx;
}
