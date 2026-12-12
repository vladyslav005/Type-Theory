import {type ReactNode, useMemo} from "react";
import {Provider as ReduxProvider} from "react-redux";
import {store} from "./store";
import {DependencyProvider} from "./di/DependencyProvider.tsx";
import {makeDependencies} from "./di/makeDependencies.ts";
import {Toaster} from "@/shared/components/ui/sonner.tsx";
import {ThemeProvider} from "next-themes";
import {MathJaxContext} from "better-react-mathjax";
import {useHtmlLang} from "@/i18n/useHtmlLang.ts";


// Served by the self-hosted-mathjax Vite plugin; the full bundle needs no extension loading.
const MATHJAX_SRC = `${import.meta.env.BASE_URL}mathjax/tex-chtml-full.js`;
const MATHJAX_CONFIG = {
  options: {
    enableMenu: false,
    a11y: {
      enableExplorer: false,
      speech: false,
      braille: false,
    },
  },
};

export function AppProviders({children}: { children: ReactNode }) {

  useHtmlLang();

  const repos = useMemo(() => (makeDependencies()), []);

  return (
    <ReduxProvider store={store}>
      <DependencyProvider value={repos}>
        <ThemeProvider attribute="class" defaultTheme="system" storageKey="theme" enableSystem>
          <MathJaxContext version={3} src={MATHJAX_SRC} config={MATHJAX_CONFIG}>
            {children}
            <Toaster/>
          </MathJaxContext>
        </ThemeProvider>
      </DependencyProvider>
    </ReduxProvider>
  );
}