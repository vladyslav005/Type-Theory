const SHORTCUTS: [RegExp, string][] = [
  [/\\forall\s?/g, "∀"],
  [/\\Gamma\s?/g, "Γ"],
  [/\\emptyset\s?/g, "∅"],
  [/\\in\b\s?/g, "∈"],
  [/\\lambda\s?/g, "λ"],
  [/\\cup\b\s?/g, "∪"],
  [/\\setminus\b\s?/g, "∖"],
  [/\\(?:times|cross|x)\b/g, "×"],
  [/->/g, "→"],
  [/⟨/g, "<"],
  [/⟩/g, ">"],
];

export function applyShortcuts(text: string): string {
  return SHORTCUTS.reduce((acc, [pattern, symbol]) => acc.replace(pattern, symbol), text);
}

