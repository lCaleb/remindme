"use client";

import { useEffect, useRef, type ReactNode } from "react";

type AppWorkspaceProps = {
  header: ReactNode;
  primary: ReactNode;
  navigation: ReactNode;
  status?: ReactNode;
  secondary?: ReactNode;
  secondaryLabelledBy?: string;
  footer?: ReactNode;
};

/** Una sola composición: móvil apilado y escritorio con cabecera y lateral. */
export function AppWorkspace({
  header,
  primary,
  navigation,
  status,
  secondary,
  secondaryLabelledBy,
  footer,
}: AppWorkspaceProps) {
  const navigationRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const navigation = navigationRef.current;
    if (!navigation) return;
    const root = document.documentElement;
    const previous = root.style.getPropertyValue("--app-mobile-nav-height");
    const measure = () => {
      root.style.setProperty(
        "--app-mobile-nav-height",
        `${Math.ceil(navigation.getBoundingClientRect().height)}px`,
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(navigation);
    return () => {
      observer.disconnect();
      if (previous) root.style.setProperty("--app-mobile-nav-height", previous);
      else root.style.removeProperty("--app-mobile-nav-height");
    };
  }, []);

  return (
    <main
      className={`mx-auto w-full max-w-workspace space-y-8 px-screen pb-mobile-clearance pt-8 sm:pt-12 lg:grid lg:items-start lg:gap-x-8 lg:gap-y-8 lg:space-y-0 lg:px-8 lg:py-8 xl:px-10 ${secondary ? "lg:max-w-desktop lg:grid-cols-workspace" : "lg:grid-cols-workspace-main"}`}
    >
      <header className="space-y-2 lg:col-span-full lg:flex lg:items-center lg:gap-8 lg:space-y-0 lg:border-b lg:border-line lg:pb-6">
        {header}
      </header>
      <div className="grid items-start gap-8 lg:contents">
        <div className="mx-auto flex w-full max-w-app flex-col gap-6 lg:contents">
          <div className="space-y-6 lg:col-start-2 lg:row-start-2">
            {primary}
          </div>
          <div
            ref={navigationRef}
            className="fixed inset-x-0 bottom-0 z-40 lg:sticky lg:inset-x-auto lg:bottom-auto lg:top-8 lg:z-auto lg:col-start-1 lg:row-start-2 lg:self-start"
          >
            {navigation}
          </div>
          {status && (
            <div
              className="text-caption text-subtle lg:col-start-1 lg:row-start-3"
              aria-live="polite"
            >
              {status}
            </div>
          )}
        </div>
        {secondary && (
          <section
            aria-labelledby={secondaryLabelledBy}
            className="mx-auto w-full max-w-app space-y-6 lg:col-start-3 lg:row-start-2 lg:mx-0 lg:max-w-payment lg:justify-self-end"
          >
            {secondary}
          </section>
        )}
      </div>
      {footer && (
        <footer className="mx-auto w-full max-w-app border-t border-line pt-4 text-caption text-subtle lg:col-start-2 lg:row-start-3 lg:mx-0 lg:max-w-none">
          {footer}
        </footer>
      )}
    </main>
  );
}
