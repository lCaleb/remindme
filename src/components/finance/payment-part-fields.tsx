"use client";
import { MoneyInput } from "@/components/ui/money-input";
import { SelectField } from "@/components/ui/select-field";
import { Notice } from "@/components/ui/notice";
import { Button } from "@/components/ui/button";
import { CommitmentFinanceAdjustment } from "./commitment-finance-adjustment";
import { PaymentInterestEstimate } from "./payment-interest-estimate";
import { formatMoney } from "@/lib/money";
import { plannedBreakdownError } from "@/lib/demo-installments";
import {
  hasInterest,
  nextInstallment,
  type Commitment,
  type PaymentPart,
} from "@/lib/demo-finance";

export function PaymentPartFields({
  commitment,
  part,
  onChange,
  main = false,
  date,
  correcting = false,
}: {
  commitment: Commitment;
  part: PaymentPart;
  onChange: (patch: Partial<PaymentPart>) => void;
  main?: boolean;
  date: string;
  correcting?: boolean;
}) {
  const suffix = main ? "" : ` · ${commitment.name}`;
  const installment = nextInstallment(commitment);
  const planned = installment?.plannedBreakdown;
  return (
    <fieldset className="min-w-0 space-y-4">
      <legend className="mb-3 font-subtitle text-subtitle font-medium">
        {commitment.name}
      </legend>
      <MoneyInput
        label={main ? "¿Cuánto pagaste?" : `Importe para ${commitment.name}`}
        valueCents={part.amountCents}
        suggestedCents={
          nextInstallment(commitment)?.remainingCents ??
          commitment.schedule?.amountCents ??
          0
        }
        onValueChange={(amountCents) => onChange({ amountCents })}
        hint="Si vacías el campo y sales, vuelve la cuota sugerida. Puedes pagar menos o más."
      />
      {hasInterest(commitment) && (
        <>
          <CommitmentFinanceAdjustment item={commitment} kind="rate" disabled={correcting} />
          <CommitmentFinanceAdjustment item={commitment} kind="balance" disabled={correcting} />
          {correcting && <p className="text-caption text-subtle">La corrección usa las condiciones anteriores. Termina o descarta esta corrección para ajustar la tasa actual.</p>}
          {planned &&
            !plannedBreakdownError(
              planned,
              installment!.originalCents ?? installment!.remainingCents,
            ) && (
              <Notice title="Desglose previsto de la próxima cuota">
                <p>
                  Capital {formatMoney(planned.capitalCents!)} · intereses{" "}
                  {formatMoney(planned.interestCents!)} · cargos{" "}
                  {formatMoney(planned.chargesCents!)}. Revisa los valores
                  realmente cobrados.
                </p>
                {part.amountCents === installment!.remainingCents &&
                  installment!.remainingCents ===
                    (installment!.originalCents ??
                      installment!.remainingCents) && (
                    <Button
                      variant="secondary"
                      onClick={() =>
                        onChange({
                          ...planned,
                          bankMode: "known",
                          capitalConfirmed: false,
                        })
                      }
                    >
                      Usar desglose previsto{suffix}
                    </Button>
                  )}
              </Notice>
            )}
          <SelectField
            label={`¿Cómo se distribuye este pago?${suffix}`}
            value={part.bankMode}
            onValueChange={(mode) =>
              onChange({
                bankMode: mode as PaymentPart["bankMode"],
                capitalConfirmed: false,
              })
            }
            options={[
              { value: "auto", label: "Calcular automáticamente (estimado)" },
              { value: "pending", label: "Registrar sin calcular ni reducir capital" },
              {
                value: "known",
                label: "Cuota con capital, intereses y cargos",
              },
              { value: "capital", label: "Abono extraordinario a capital" },
            ]}
          />
          {part.bankMode === "auto" && <>
            <PaymentInterestEstimate item={commitment} part={part} date={date} />
            <details className="space-y-3">
              <summary className="min-h-control cursor-pointer py-3 text-brand">Otros cargos del pago (opcional)</summary>
              <MoneyInput label={`Seguros y otros cargos${suffix}`} valueCents={part.chargesCents ?? 0}
                onValueChange={chargesCents => onChange({ chargesCents: chargesCents ?? 0 })} />
            </details>
          </>}
          {part.bankMode === "known" && (
            <>
              <MoneyInput
                label={`Capital${suffix}`}
                valueCents={part.capitalCents}
                onValueChange={(capitalCents) => onChange({ capitalCents })}
              />
              <MoneyInput
                label={`Intereses${suffix}`}
                valueCents={part.interestCents}
                onValueChange={(interestCents) => onChange({ interestCents })}
              />
              <MoneyInput
                label={`Seguros y otros cargos${suffix}`}
                valueCents={part.chargesCents}
                onValueChange={(chargesCents) => onChange({ chargesCents })}
              />
            </>
          )}
          {part.bankMode === "capital" && (
            <label className="flex min-h-control items-start gap-3">
              <input
                type="checkbox"
                className="mt-1 size-5 accent-brand"
                checked={part.capitalConfirmed}
                onChange={(e) =>
                  onChange({ capitalConfirmed: e.target.checked })
                }
              />
              <span>
                Confirmo que se aplicó a capital de {commitment.name}, separado
                de las cuotas.
              </span>
            </label>
          )}
        </>
      )}
    </fieldset>
  );
}
