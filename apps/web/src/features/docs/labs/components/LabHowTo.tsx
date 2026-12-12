import {Fragment, useState} from "react";
import {useTranslation} from "react-i18next";
import {Info} from "lucide-react";

const STORAGE_KEY = "tt.labHowTo.closed";
const ITEMS = ["start", "saved", "done", "guide", "solution", "symbols"] as const;

// `code` in the texts becomes inline code.
function withCode(text: string) {
  return text.split(/`([^`]+)`/).map((part, i) => (i % 2 === 1
    ? <code key={i} className="rounded bg-muted px-1 font-mono text-[0.9em]">{part}</code>
    : <Fragment key={i}>{part}</Fragment>));
}

// Open until the student closes it once; then it stays closed on every lab.
export function LabHowTo() {
  const {t} = useTranslation();
  const [open] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) !== "1";
    } catch {
      return true;
    }
  });

  return (
    <details
      open={open}
      onToggle={(e) => {
        try {
          localStorage.setItem(STORAGE_KEY, e.currentTarget.open ? "0" : "1");
        } catch {
          // storage unavailable: the box just opens again next time
        }
      }}
      className="rounded-lg border bg-muted/20 px-4 py-3 text-sm"
    >
      <summary className="flex cursor-pointer items-center gap-2 font-medium">
        <Info className="h-4 w-4 shrink-0 text-primary"/>
        {t("labHowTo.title")}
      </summary>
      <ul className="mt-2 list-disc space-y-1.5 pl-6 text-muted-foreground">
        {ITEMS.map((item) => <li key={item}>{withCode(t(`labHowTo.${item}`))}</li>)}
      </ul>
    </details>
  );
}
