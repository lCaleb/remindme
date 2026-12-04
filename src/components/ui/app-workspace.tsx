import type { ReactNode } from "react";

type AppWorkspaceProps = {
  header: ReactNode;
  primary: ReactNode;
  navigation: ReactNode;
  status?: ReactNode;
  secondary: ReactNode;
  secondaryLabelledBy: string;
};

/** Una sola composición: móvil apilado y escritorio con cabecera y lateral. */
export function AppWorkspace({ header, primary, navigation, status, secondary, secondaryLabelledBy }: AppWorkspaceProps) {
  return (
    <main className="mx-auto w-full max-w-workspace space-y-8 px-screen py-8 sm:py-12 lg:grid lg:max-w-desktop lg:grid-cols-workspace lg:items-start lg:gap-x-8 lg:gap-y-8 lg:space-y-0 lg:px-8 lg:py-8 xl:px-10">
      <header className="space-y-2 lg:col-span-3 lg:flex lg:items-center lg:gap-8 lg:space-y-0 lg:border-b lg:border-line lg:pb-6">{header}</header>
      <div className="grid items-start gap-8 lg:contents">
        <div className="mx-auto w-full max-w-app space-y-6 lg:contents">
          <div className="space-y-6 lg:col-start-2 lg:row-start-2">{primary}</div>
          <div className="lg:sticky lg:top-8 lg:col-start-1 lg:row-start-2 lg:self-start">{navigation}</div>
          {status && <div className="text-caption text-subtle lg:col-start-1 lg:row-start-3" aria-live="polite">{status}</div>}
        </div>
        <section aria-labelledby={secondaryLabelledBy} className="mx-auto w-full max-w-app space-y-6 lg:col-start-3 lg:row-start-2 lg:mx-0 lg:max-w-payment lg:justify-self-end">{secondary}</section>
      </div>
    </main>
  );
}
