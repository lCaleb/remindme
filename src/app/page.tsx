import { Sprout } from "lucide-react";
import { Panel } from "@/components/ui/panel";
import { APP_NAME } from "@/config/app";
import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-app flex-col gap-section px-screen py-8 sm:py-12">
      <header className="flex items-center justify-between gap-4">
        <p className="font-title text-body font-medium">{APP_NAME}</p>
        <span className="rounded-field bg-secondary px-3 py-2 text-caption text-subtle">En preparación</span>
      </header>

      <Panel aria-labelledby="welcome-title">
        <Sprout aria-hidden="true" className="absolute right-5 top-5 size-5 text-brand opacity-50" />
        <h1 id="welcome-title" className="max-w-60 pr-3 font-title text-title">Un paso a la vez.</h1>
        <p className="mt-4 font-subtitle text-subtitle text-subtle">Ya tenemos un lugar para empezar.</p>
        <p className="mt-8 text-body">La base del proyecto está lista. Las pantallas se construirán con el diseño que elegimos.</p>
      </Panel>

      <section aria-labelledby="next-phase" className="space-y-3">
        <h2 id="next-phase" className="font-subtitle text-subtitle font-medium">Lo que sigue</h2>
        <p className="text-body text-subtle">Inicio, compromisos y pagos con datos de ejemplo. Después conectaremos la cuenta de Google y la base de datos.</p>
      </section>
      <Link href="/sistema-visual" className="inline-flex min-h-control items-center text-brand underline underline-offset-4">Ver componentes y diseño</Link>
      <p className="mt-auto pt-6 text-caption text-subtle">Esta base todavía no registra pagos ni saldos reales.</p>
    </main>
  );
}
