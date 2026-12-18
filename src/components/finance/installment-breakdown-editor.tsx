"use client";
import { useState } from "react";
import type { Installment, PlannedBreakdown } from "@/lib/demo-finance";
import { SelectField } from "@/components/ui/select-field";
import { TextField } from "@/components/ui/text-field";
import { MoneyInput } from "@/components/ui/money-input";
import { plannedBreakdownError } from "@/lib/demo-installments";

export function InstallmentBreakdownEditor({
  rows,
  onChange,
  recurring = false,
}: {
  rows: Installment[];
  onChange: (rows: Installment[]) => void;
  recurring?: boolean;
}) {
  const [mode, setMode] = useState("all");
  const [from, setFrom] = useState(1);
  const [to, setTo] = useState(rows.length);
  const validRange =
    Number.isInteger(from) &&
    Number.isInteger(to) &&
    from >= 1 &&
    to >= from &&
    to <= rows.length;
  const targets = rows.filter(
    (_, i) => mode === "all" || (validRange && i >= from - 1 && i < to),
  );
  const known =
    targets.length > 0 && targets.every((r) => !!r.plannedBreakdown);
  const mixed = targets.some((r) => !!r.plannedBreakdown) && !known;
  const empty: PlannedBreakdown = {
    capitalCents: null,
    interestCents: null,
    chargesCents: null,
  };
  const edit = (change: (row: Installment) => Installment) =>
    onChange(
      rows.map((row, i) =>
        mode === "all" || (validRange && i >= from - 1 && i < to)
          ? change(row)
          : row,
      ),
    );
  const common = (field: keyof PlannedBreakdown) =>
    targets.every(
      (r) =>
        r.plannedBreakdown?.[field] === targets[0]?.plannedBreakdown?.[field],
    )
      ? (targets[0]?.plannedBreakdown?.[field] ?? null)
      : null;
  const invalid = targets.find((row) =>
    plannedBreakdownError(
      row.plannedBreakdown,
      row.originalCents ?? row.remainingCents,
    ),
  );
  return (
    <section
      aria-label="Intereses previstos"
      className="space-y-4 rounded-field bg-inset p-4 sm:p-5"
    >
      <h3 className="font-medium">Capital, intereses y cargos de las cuotas</h3>
      <p className="text-subtle">
        La cuota total ya incluye estos valores. El desglose previsto no
        registra pagos ni reduce el capital pendiente. Puedes cambiarlo antes de
        pagar.
      </p>
      {!recurring && rows.length > 1 && (
        <SelectField
          label="¿Qué cuotas quieres desglosar?"
          value={mode}
          onValueChange={setMode}
          options={[
            { value: "all", label: "Todas las cuotas" },
            { value: "range", label: "Una cuota o un rango" },
          ]}
        />
      )}
      {mode === "range" && !recurring && (
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Desglosar desde la cuota"
            type="number"
            min={1}
            max={rows.length}
            value={from || ""}
            onChange={(e) => setFrom(Number(e.target.value))}
          />
          <TextField
            label="Desglosar hasta la cuota"
            type="number"
            min={from || 1}
            max={rows.length}
            value={to || ""}
            onChange={(e) => setTo(Number(e.target.value))}
          />
        </div>
      )}
      {mode === "range" && !validRange ? (
        <p role="status" className="text-error">
          Elige un rango entre 1 y {rows.length}.
        </p>
      ) : (
        <>
          <SelectField
            label="¿Conoces el desglose de estas cuotas?"
            value={mixed ? "mixed" : known ? "known" : "pending"}
            onValueChange={(value) =>
              edit((row) => ({
                ...row,
                plannedBreakdown:
                  value === "pending"
                    ? undefined
                    : (row.plannedBreakdown ?? empty),
              }))
            }
            options={[
              ...(mixed
                ? [{ value: "mixed", label: "Hay cuotas con y sin desglose" }]
                : []),
              { value: "pending", label: "Todavía no lo conozco" },
              { value: "known", label: "Sí, quiero indicar los valores" },
            ]}
          />
          {(known || mixed) && (
            <>
              <p className="text-caption text-subtle">
                Cada campo se aplica a las cuotas seleccionadas. Si sus valores
                difieren, se muestra vacío hasta que escribas un valor común.
              </p>
              {(
                [
                  ["capitalCents", "Capital previsto por cuota"],
                  ["interestCents", "Intereses previstos por cuota"],
                  ["chargesCents", "Seguros y cargos previstos por cuota"],
                ] as const
              ).map(([field, label]) => (
                <MoneyInput
                  key={field}
                  label={label}
                  valueCents={common(field)}
                  onValueChange={(value) =>
                    edit((row) => ({
                      ...row,
                      plannedBreakdown: {
                        ...(row.plannedBreakdown ?? empty),
                        [field]: value,
                      },
                    }))
                  }
                />
              ))}
              {invalid && (
                <p role="status" className="text-error">
                  {plannedBreakdownError(
                    invalid.plannedBreakdown,
                    invalid.originalCents ?? invalid.remainingCents,
                  )}
                </p>
              )}
            </>
          )}
          {!known && !mixed && (
            <p className="text-caption text-subtle">
              Puedes continuar sin desglose y completarlo al registrar el pago.
            </p>
          )}
        </>
      )}
      <p className="text-caption text-subtle">
        {recurring
          ? "Se aplica al importe habitual. Las excepciones con otro importe quedan sin desglose."
          : `${targets.length} cuota(s) seleccionada(s).`}{" "}
        Los cambios quedan en el borrador; revisa el compromiso al final.
      </p>
      {known && !invalid && (
        <p role="status" className="text-brand">
          Desglose completo para las cuotas seleccionadas.
        </p>
      )}
    </section>
  );
}
