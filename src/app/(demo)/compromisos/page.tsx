"use client";
import { useDemo } from "@/components/finance/demo-provider";
import { CommitmentList } from "@/components/finance/commitment-list";
import Link from "next/link";
import { actionLink, quietLink } from "@/components/finance/finance-workspace";

export default function CommitmentsPage() {
  const { state } = useDemo();
  return (
    <>
      <div className="space-y-3">
        <h1 className="font-title text-title">Cada compromiso, en su lugar.</h1>
        <p className="text-subtle">
          Consulta lo pendiente y registra los pagos que ya hiciste.
        </p>
      </div>
      <div className="flex flex-wrap gap-3">
        <Link href="/compromisos/nuevo" className={actionLink}>
          Crear compromiso
        </Link>
        <Link href="/calendario" className={quietLink}>
          Ver calendario →
        </Link>
        <Link href="/contrapartes" className={quietLink}>
          Contrapartes →
        </Link>
      </div>
      <CommitmentList commitments={state.commitments} />
    </>
  );
}
