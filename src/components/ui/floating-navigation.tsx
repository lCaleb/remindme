import { NavigationItems, type NavigationProps } from "./navigation-items";
import { NavigationIndicator } from "./navigation-indicator";

/** Navegación elegida: vidrio flotante en móvil y lateral sólido en escritorio. */
export function FloatingNavigation({ current, onSelect, desktopSidebar = false }: NavigationProps) {
  return (
    <div className={`pb-nav-safe pl-nav-left pr-nav-right ${desktopSidebar ? "lg:p-0" : ""}`}>
      <nav aria-label="Navegación principal" className={`relative isolate mx-auto grid w-full max-w-app grid-cols-3 gap-1 rounded-nav-floating border border-glass-line bg-surface p-1 shadow-glass supports-backdrop-filter:bg-glass supports-backdrop-filter:backdrop-blur-navigation supports-backdrop-filter:backdrop-saturate-navigation supports-backdrop-filter:bg-glass-sheen ${desktopSidebar ? "lg:max-w-none lg:grid-cols-1 lg:gap-2 lg:rounded-none lg:border-0 lg:bg-canvas lg:p-0 lg:shadow-none lg:backdrop-filter-none lg:bg-none lg:supports-backdrop-filter:bg-canvas lg:supports-backdrop-filter:bg-none" : ""}`}>
        <NavigationIndicator current={current} desktopSidebar={desktopSidebar} />
        <NavigationItems current={current} onSelect={onSelect} desktopSidebar={desktopSidebar} />
      </nav>
    </div>
  );
}
