// What to fix for the parser messages students meet most; English like the messages themselves.
const PARSE_HINTS: [RegExp, string][] = [
  [/^token recognition error/, "This character isn't part of the language. Write λ as \\ or \\lambda and → as ->."],
  [/^missing '\)'/, "Close every ( with a )."],
  [/^no viable alternative/, "Check the parentheses, the . after λx : T, and that every if has both then and else."],
  [/^extraneous input/, "Remove it, or check that the previous declaration ends with ;."],
  [/expecting '\.'/, "Put a . after the λ's parameter and its type: λx : T . body."],
  [/^mismatched input .* expecting (\{':', ';'\}|';'|<EOF>)/, "Something is left over after a complete term: look for an extra part (e.g. a second else) or a missing ; between declarations."],
  [/^mismatched input/, "Check the parentheses and the order of the parts around this point."],
];

export function parseHint(message: string): string | undefined {
  return PARSE_HINTS.find(([pattern]) => pattern.test(message))?.[1];
}

export function withParseHint(message: string): string {
  const hint = parseHint(message);
  return hint ? `${message} — ${hint}` : message;
}
