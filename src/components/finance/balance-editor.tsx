"use client";
import { useState } from "react";
import { useDemo } from "./demo-provider";
import { adjustBalance } from "@/lib/demo-finance";
import { MoneyInput } from "@/components/ui/money-input";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";

export function BalanceEditor({
  accountId,
  onDone,
}: {
  accountId: string;
  onDone?: () => void;
}) {
  const { state, update } = useDemo();
  const [value, setValue] = useState<number | null>(null);
  const [saved, setSaved] = useState(false);
  const account = state.accounts.find((item) => item.id === accountId);
  if (!account) return null;
  return (
    <form
      className="space-y-4"
      onSubmit={async (event) => {
        event.preventDefault();
        if (value === null) return;
        if (await update((current) => adjustBalance(current, accountId, value))) {
          setSaved(true);
          onDone?.();
        }
      }}
    >
      <MoneyInput
        label={`Saldo real de ${account.name}`}
        valueCents={value}
        onValueChange={(cents) => {
          setValue(cents);
          setSaved(false);
        }}
        hint="Es el total que tienes ahora, no un importe para sumar. Puedes indicar $0."
      />
      <p className="text-caption text-subtle">
        Se guardará como ajuste de saldo, separado de ingresos y gastos.
      </p>
      <Button type="submit" disabled={value === null}>
        Guardar saldo real
      </Button>
      {saved && (
        <Notice title="Saldo real actualizado">
          Se guardó el ajuste de saldo.
        </Notice>
      )}
    </form>
  );
}
