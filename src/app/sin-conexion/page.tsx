import { Panel } from "@/components/ui/panel";
import { Button } from "@/components/ui/button";
import { APP_NAME } from "@/config/app";

export const metadata = { title: "Sin conexión · " + APP_NAME };

export default function OfflinePage() {
  return (
    <main className="mx-auto max-w-payment space-y-5 px-screen py-12">
      <p className="font-medium text-brand">{APP_NAME}</p>
      <Panel variant="content">
        <div className="space-y-4">
          <h1 className="font-title text-title">Sin conexión</h1>
          <p className="text-subtle">Vuelve a conectarte para consultar tus datos y retomar tus borradores guardados.</p>
          <form action="/" method="get"><Button type="submit">Reintentar</Button></form>
          <details className="text-subtle">
            <summary className="cursor-pointer py-2 text-brand">Ayuda para volver</summary>
            <p>Comprueba tu conexión y pulsa Reintentar. Si acababas de enviar un pago, busca el registro en el historial antes de repetirlo.</p>
          </details>
        </div>
      </Panel>
    </main>
  );
}
