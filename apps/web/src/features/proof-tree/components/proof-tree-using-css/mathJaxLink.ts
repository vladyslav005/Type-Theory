import type {MouseEvent} from "react";

// MathJax 3 renders \href{key}{…} as a real <a href="key">; the default is cancelled so the browser never follows it.
export function mathJaxLinkKey(e: MouseEvent<HTMLElement>): string | null {
  const anchor = (e.target as HTMLElement).closest("a");
  if (!anchor || !e.currentTarget.contains(anchor)) return null;
  e.preventDefault();
  return anchor.getAttribute("data-mjx-href") ?? anchor.getAttribute("href");
}
