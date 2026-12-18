import { PaymentCorrectionForm } from "@/components/finance/payment-correction-form";
import { safeReturnTo } from "@/lib/auth/navigation";

export default async function CorrectionPage({ searchParams }: { searchParams: Promise<{ pago?: string; volver?: string }> }) {
  const { pago, volver } = await searchParams;
  return <PaymentCorrectionForm key={pago} paymentId={pago ?? ""} returnTo={safeReturnTo(volver)} />;
}
