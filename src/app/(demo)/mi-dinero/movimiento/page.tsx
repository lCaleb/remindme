import { MovementForm } from "@/components/finance/movement-form";
import type { MoneyOperation } from "@/lib/demo-operations";
export default async function MovementPage({
  searchParams,
}: {
  searchParams: Promise<{ tipo?: string; compromiso?: string; pago?: string }>;
}) {
  const p = await searchParams;
  const kind = ["income", "expense", "transfer", "disbursement"].includes(
    p.tipo ?? "",
  )
    ? (p.tipo as MoneyOperation["kind"])
    : "income";
  return <MovementForm key={p.pago ?? kind} kind={p.pago ? "expense" : kind} commitmentId={p.compromiso} paymentId={p.pago} />;
}
