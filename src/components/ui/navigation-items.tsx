import { CalendarCheck, House, Wallet } from "lucide-react";
import Link from "next/link";

const destinations = [
  { id: "home", label: "Inicio", href: "/", Icon: House },
  { id: "commitments", label: "Compromisos", href: "/compromisos", Icon: CalendarCheck },
  { id: "money", label: "Mi dinero", href: "/mi-dinero", Icon: Wallet },
] as const;

export type NavigationDestination = typeof destinations[number]["id"];
export const navigationIndex = (current: NavigationDestination) => destinations.findIndex((item) => item.id === current);
export type NavigationProps = {
  current: NavigationDestination;
  onSelect?: (destination: NavigationDestination) => void;
  desktopSidebar?: boolean;
};

/** Destinos y comportamiento comunes al vidrio móvil y al lateral. */
export function NavigationItems({ current, onSelect, desktopSidebar }: NavigationProps) {
  return destinations.map(({ id, label, href, Icon }) => {
    const activeStyle = `text-content ${desktopSidebar ? "lg:bg-secondary lg:text-brand" : ""}`;
    const className = `relative z-10 flex min-h-nav-item min-w-0 flex-col items-center justify-center gap-2 rounded-full px-2 py-2 text-caption motion-safe:transition-colors motion-safe:duration-nav ${desktopSidebar ? "lg:min-h-control lg:flex-row lg:justify-start lg:gap-3 lg:rounded-action lg:px-4 lg:py-3 lg:text-body" : ""} ${id === current ? activeStyle : "text-subtle"}`;
    const content = <><Icon aria-hidden="true" className="size-6 lg:size-5" /><span>{label}</span></>;
    return onSelect ? (
      <button key={id} type="button" className={className} aria-current={id === current ? "page" : undefined} onClick={() => onSelect(id)}>{content}</button>
    ) : (
      <Link key={id} href={href} className={className} aria-current={id === current ? "page" : undefined}>{content}</Link>
    );
  });
}
