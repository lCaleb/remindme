import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "./button";

type BackProps = { label: string } & (
  | { href: string; onBack?: never }
  | { href?: never; onBack: () => void }
);

export function BackControl({ label, href, onBack }: BackProps) {
  const content = (
    <>
      <ArrowLeft aria-hidden="true" className="size-4 shrink-0" />
      <span>{label}</span>
    </>
  );
  return (
    <nav aria-label="Regreso">
      {href !== undefined ? (
        <Link
          href={href}
          className="inline-flex min-h-control items-center gap-2 py-2 font-medium text-brand underline-offset-4 hover:underline"
        >
          {content}
        </Link>
      ) : (
        <Button variant="quiet" className="justify-start px-0" onClick={onBack}>
          {content}
        </Button>
      )}
    </nav>
  );
}
