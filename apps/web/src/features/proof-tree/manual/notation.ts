// Type variables, so no Greek keyboard is needed.
export const GREEK: [string, string][] = [
  ["alpha", "α"], ["beta", "β"], ["gamma", "γ"], ["delta", "δ"], ["epsilon", "ε"], ["zeta", "ζ"], ["eta", "η"], ["theta", "θ"],
];

const SHORTCUTS: [RegExp, string][] = [
  [/\\forall\s?/g, "∀"],
  [/\\Gamma\s?/g, "Γ"],
  [/\\emptyset\s?/g, "∅"],
  [/\\in\b\s?/g, "∈"],
  [/\\lambda\s?/g, "λ"],
  [/\\cup\b\s?/g, "∪"],
  [/\\setminus\b\s?/g, "∖"],
  [/\\(?:times|cross)\b/g, "×"],
  ...GREEK.map(([name, letter]): [RegExp, string] => [new RegExp(`\\\\${name}(?![A-Za-z])`, "g"), letter]),
  [/->/g, "→"],
  [/⟨/g, "<"],
  [/⟩/g, ">"],
];

export function applyShortcuts(text: string): string {
  return SHORTCUTS.reduce((acc, [pattern, symbol]) => acc.replace(pattern, symbol), text);
}

