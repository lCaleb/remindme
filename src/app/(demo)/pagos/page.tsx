import { PaymentFlow } from "@/components/finance/payment-flow";

export default async function PaymentPage({
  searchParams,
}: {
  searchParams: Promise<{
    compromiso?: string;
    origen?: string;
    volver?: string;
    detalle?: string;
  }>;
}) {
  const { compromiso, origen, volver, detalle } = await searchParams;
  return (
    <PaymentFlow
      key={`${compromiso ?? ""}:${origen ?? ""}:${volver ?? ""}:${detalle ?? ""}`}
      requestedId={compromiso}
      requestedSource={origen}
      returnOrigin={volver}
      returnCommitmentId={detalle}
    />
  );
}
