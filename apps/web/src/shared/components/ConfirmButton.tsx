import {useEffect, useState, type ComponentProps, type ReactNode} from "react";
import {useTranslation} from "react-i18next";
import {Button} from "@/shared/components/ui/button.tsx";
import {cn} from "@/shared/lib/utils.ts";

const ARMED_MS = 3000;

// A button that throws away the student's work: the first click only asks, a second click within a few seconds does it.
export function ConfirmButton({onConfirm, children, className, confirmLabel, ...props}: Omit<ComponentProps<typeof Button>, "onClick"> & {
  onConfirm: () => void;
  children: ReactNode;
  confirmLabel?: string;
}) {
  const {t} = useTranslation();
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const timer = window.setTimeout(() => setArmed(false), ARMED_MS);
    return () => window.clearTimeout(timer);
  }, [armed]);

  return (
    <Button
      {...props}
      className={cn(className, armed && "text-destructive hover:text-destructive")}
      onBlur={() => setArmed(false)}
      onClick={() => {
        if (!armed) return setArmed(true);
        setArmed(false);
        onConfirm();
      }}
    >
      {armed ? confirmLabel ?? t("lectureWidgets.confirmReset") : children}
    </Button>
  );
}
