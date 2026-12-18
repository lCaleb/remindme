"use client";
import { useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { HELP, helpSection } from "@/config/help";
import { useDemo } from "./demo-provider";

export function ContextHelp() {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  const { state } = useDemo();
  const section = helpSection(path), content = HELP[section];
  return <>
    <Button variant="quiet" onClick={() => setOpen(true)}>Guíame</Button>
    {open && <Modal title={content.title} closeLabel="Cerrar guía" onClose={() => setOpen(false)}>
      <ol className="space-y-5">
        {content.steps.map((step, index) => <li key={step.title} className="space-y-2">
          <h3 className="font-subtitle text-subtitle font-medium">{index + 1}. {step.title}</h3>
          <p className="text-subtle">{step.text}</p>
        </li>)}
      </ol>
      {section === "home" && <div className="mt-6 flex flex-wrap gap-3">
        <Link href={state.accounts.length ? "/mi-dinero" : "/mi-dinero/cuentas?crear=1"} onClick={() => setOpen(false)} className="inline-flex min-h-control items-center text-brand underline underline-offset-4">Organizar mi dinero →</Link>
        <Link href={state.commitments.length ? "/compromisos" : "/compromisos/nuevo"} onClick={() => setOpen(false)} className="inline-flex min-h-control items-center text-brand underline underline-offset-4">Organizar compromisos →</Link>
      </div>}
    </Modal>}
  </>;
}
