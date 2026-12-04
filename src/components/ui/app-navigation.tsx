import { CalendarCheck, House, Wallet } from "lucide-react";
import Link from "next/link";

const destinations = [
  { id: "home", label: "Inicio", href: "/", Icon: House },
  { id: "commitments", label: "Compromisos", href: "/compromisos", Icon: CalendarCheck },
  { id: "money", label: "Mi dinero", href: "/mi-dinero", Icon: Wallet },
] as const;

export function AppNavigation({ current, onSelect, desktopSidebar = false }: {
  current: typeof destinations[number]["id"];
  onSelect?: (destination: typeof destinations[number]["id"]) => void;
  desktopSidebar?: boolean;
}) {
  return (
    <nav aria-label="Navegación principal" className={`grid grid-cols-3 gap-1 border-t border-line bg-canvas p-3 ${desktopSidebar ? "lg:grid-cols-1 lg:gap-2 lg:border-t-0 lg:p-0" : ""}`}>
      {destinations.map(({ id, label, href, Icon }) => {
        const className = `flex min-h-control min-w-0 flex-col items-center justify-center gap-2 rounded-action px-1 py-3 text-caption ${desktopSidebar ? "lg:flex-row lg:justify-start lg:gap-3 lg:px-4 lg:text-body" : ""} ${id === current ? "bg-secondary text-brand" : "text-subtle"}`;
        const content = <><Icon aria-hidden="true" className="size-5" /><span>{label}</span></>;
        return onSelect ? (
          <button key={id} type="button" className={className} aria-current={id === current ? "page" : undefined} onClick={() => onSelect(id)}>{content}</button>
        ) : (
          <Link key={id} href={href} className={className} aria-current={id === current ? "page" : undefined}>{content}</Link>
        );
      })}
    </nav>
  );
}
