import type { CSSProperties } from "react";
import { navigationIndex, type NavigationDestination } from "./navigation-items";

/** La pieza exterior conserva su identidad para deslizarse; la interior se deforma suavemente. */
export function NavigationIndicator({ current, desktopSidebar }: { current: NavigationDestination; desktopSidebar?: boolean }) {
  return (
    <span aria-hidden="true" data-testid="navigation-indicator"
      style={{ "--app-nav-index": navigationIndex(current) } as CSSProperties}
      className={`pointer-events-none absolute bottom-1 left-1 top-1 w-nav-indicator translate-x-nav-current motion-safe:transition-nav motion-safe:duration-nav motion-safe:ease-liquid ${desktopSidebar ? "lg:hidden" : ""}`}>
      <span key={current} className="block h-full w-full rounded-full border border-glass-line bg-glass-puck bg-glass-sheen shadow-glass-puck motion-safe:animate-liquid-shift" />
    </span>
  );
}
