"use client";
import { useLayoutEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { MoneyInput } from "@/components/ui/money-input";
import { SelectField } from "@/components/ui/select-field";
import { Notice } from "@/components/ui/notice";
import {
  dateLabel,
  validDate,
  withinLimit,
  type Installment,
} from "@/lib/demo-finance";
import {
  defaultInstallmentPlan,
  frequencyLabel,
  generateInstallments,
  hasInstallmentAdjustments,
  installmentPlanError,
  installmentPlanKey,
  type InstallmentPlan,
} from "@/lib/demo-installments";
import { InstallmentSummary } from "./installment-summary";
import { formatMoney } from "@/lib/money";

const counts = [1, 6, 12, 18, 24, 32, 36, 48, 64, 72, 96, 120];
export function InstallmentPlanner({
  rows,
  plan: savedPlan,
  onChange,
  disabled = false,
}: {
  rows: Installment[];
  plan?: InstallmentPlan;
  onChange: (rows: Installment[], plan: InstallmentPlan) => void;
  disabled?: boolean;
}) {
  const plan = savedPlan ?? defaultInstallmentPlan(rows);
  const [error, setError] = useState("");
  const [configurationOpen, setConfigurationOpen] = useState(
    !savedPlan?.appliedKey ||
      savedPlan.appliedKey !== installmentPlanKey(savedPlan),
  );
  const configurationTitle = useRef<HTMLElement>(null);
  const [replacing, setReplacing] = useState(false);
  const [selected, setSelected] = useState(0);
  const [editMode, setEditMode] = useState("one");
  const [from, setFrom] = useState(1);
  const [to, setTo] = useState(rows.length);
  const [batchAmount, setBatchAmount] = useState<number | null>(null);
  const dirty = !!savedPlan && plan.appliedKey !== installmentPlanKey(plan);
  const prepared =
    !!savedPlan?.appliedKey && !dirty && rows.length === plan.count;
  const [valuesOpen, setValuesOpen] = useState(prepared && !plan.sameAmount);
  const valuesTitle = useRef<HTMLElement>(null);
  const focusNext = useRef(false);
  useLayoutEffect(() => {
    if (!focusNext.current) return;
    const target = valuesOpen
      ? valuesTitle.current
      : configurationTitle.current;
    target?.focus({ preventScroll: true });
    focusNext.current = false;
  }, [valuesOpen, configurationOpen]);
  function configure(patch: Partial<InstallmentPlan>) {
    onChange(rows, { ...plan, ...patch });
    setError("");
    setReplacing(false);
    setValuesOpen(false);
  }
  function nextStep() {
    focusNext.current = true;
    setConfigurationOpen(false);
    setValuesOpen(!plan.sameAmount);
    setReplacing(false);
    setError("");
  }
  function generate() {
    try {
      const next = generateInstallments(plan);
      onChange(next, { ...plan, appliedKey: installmentPlanKey(plan) });
      setSelected(0);
      setFrom(1);
      setTo(next.length);
      setReplacing(false);
      setError("");
      nextStep();
    } catch (e) {
      setError((e as Error).message);
    }
  }
  function prepare() {
    try {
      const message = installmentPlanError(plan);
      if (message) throw new Error(message);
      if (
        prepared &&
        (!plan.sameAmount ||
          rows.every((row) => row.remainingCents === plan.amountCents))
      ) {
        nextStep();
        return;
      }
      const next = generateInstallments(plan);
      const different =
        next.length !== rows.length ||
        next.some(
          (row, i) =>
            row.date !== rows[i].date ||
            row.remainingCents !== rows[i].remainingCents,
        );
      if (different && hasInstallmentAdjustments(rows, plan))
        setReplacing(true);
      else generate();
    } catch (e) {
      setError((e as Error).message);
    }
  }
  const index = Math.min(selected, Math.max(0, rows.length - 1));
  const row = rows[index];
  if (disabled) return <InstallmentSummary rows={rows} />;
  return (
    <section
      className="space-y-5 rounded-field bg-inset p-4 sm:p-5"
      aria-labelledby="plan-title"
    >
      <h2 id="plan-title" className="font-subtitle text-subtitle font-medium">
        Configura todas tus cuotas
      </h2>
      <details
        open={configurationOpen}
        onToggle={(event) => setConfigurationOpen(event.currentTarget.open)}
        className="space-y-4"
      >
        <summary
          ref={configurationTitle}
          className="min-h-control scroll-mt-16 cursor-pointer py-3 text-brand"
        >
          1. Fechas y valor inicial
        </summary>
        <SelectField
          label="Número de cuotas o vueltas"
          value={
            plan.customCount || !counts.includes(plan.count)
              ? "custom"
              : String(plan.count)
          }
          onValueChange={(count) =>
            configure(
              count === "custom"
                ? { customCount: true }
                : { customCount: false, count: Number(count) },
            )
          }
          options={[
            ...counts.map((count) => ({
              value: String(count),
              label: `${count} cuotas`,
            })),
            { value: "custom", label: "Otro número de cuotas" },
          ]}
        />
        {(plan.customCount || !counts.includes(plan.count)) && (
          <TextField
            label="Cantidad de cuotas"
            type="number"
            min={1}
            max={600}
            required
            value={plan.count || ""}
            onChange={(e) =>
              configure({ count: Number(e.target.value), customCount: true })
            }
          />
        )}
        <SelectField
          label="Frecuencia de las cuotas"
          value={plan.frequency}
          onValueChange={(frequency) =>
            configure({ frequency: frequency as InstallmentPlan["frequency"] })
          }
          options={Object.entries(frequencyLabel).map(([value, label]) => ({
            value,
            label,
          }))}
        />
        <TextField
          label="Fecha inicial de las cuotas"
          type="date"
          required
          value={plan.start}
          onChange={(e) => {
            const defaults = defaultInstallmentPlan([
              { date: e.target.value, remainingCents: 0 },
            ]);
            configure({
              start: e.target.value,
              firstDay: defaults.firstDay,
              secondDay: defaults.secondDay,
            });
          }}
        />
        {plan.frequency === "semimonthly" && (
          <>
            <TextField
              label="Día de la primera quincena"
              type="number"
              min={1}
              max={15}
              required
              value={plan.firstDay || ""}
              onChange={(e) => configure({ firstDay: Number(e.target.value) })}
            />
            <TextField
              label="Día de la segunda quincena"
              type="number"
              min={16}
              max={31}
              required
              value={plan.secondDay || ""}
              onChange={(e) => configure({ secondDay: Number(e.target.value) })}
            />
            <p className="text-caption text-subtle">
              Dos cuotas por mes a partir de la fecha inicial. Si un mes no
              tiene el día elegido, se usa su último día.
            </p>
          </>
        )}
        <SelectField
          label="¿Todas tienen el mismo importe?"
          value={plan.sameAmount ? "same" : "different"}
          onValueChange={(value) => configure({ sameAmount: value === "same" })}
          options={[
            { value: "same", label: "Sí, todas por el mismo valor" },
            { value: "different", label: "No, hay valores diferentes" },
          ]}
        />
        {!plan.sameAmount && (
          <p className="text-subtle">
            Empieza con el valor más común. Al pulsar «Definir valores
            diferentes» podrás elegir el valor de cada cuota o de un grupo.
          </p>
        )}
        <MoneyInput
          label={
            plan.sameAmount
              ? "Importe de cada cuota"
              : "Valor inicial para todas"
          }
          valueCents={plan.amountCents}
          onValueChange={(amountCents) => configure({ amountCents })}
          hint={
            plan.sameAmount
              ? "Este valor se aplicará a todas al generar."
              : "Es un punto de partida. En el siguiente paso cambias las que tengan otro valor."
          }
        />
        {replacing && (
          <Notice title="¿Empezar de nuevo las cuotas?">
            <p>
              Ya cambiaste el valor o la fecha de algunas cuotas. Al rehacerlas
              se usará el nuevo calendario y el valor inicial de{" "}
              {formatMoney(plan.amountCents ?? 0)}; esos cambios y desgloses
              previstos se perderán.
            </p>
            <div className="mt-3 flex flex-wrap gap-3">
              <Button onClick={generate}>Sí, rehacerlas y continuar</Button>
              <Button variant="quiet" onClick={() => setReplacing(false)}>
                Volver a la configuración
              </Button>
            </div>
          </Notice>
        )}
        {dirty && (
          <p className="text-caption text-subtle">
            {plan.sameAmount
              ? "Pulsa «Generar cuotas» para preparar estas fechas y valores."
              : "Pulsa «Definir valores diferentes» para continuar con estas fechas."}
          </p>
        )}
        {error && (
          <Notice title="Revisa las cuotas" tone="error">
            {error}
          </Notice>
        )}
      </details>
      {prepared && rows.length > 0 && (
        <details
          open={valuesOpen}
          onToggle={(event) => setValuesOpen(event.currentTarget.open)}
          className="space-y-4"
        >
          <summary
            ref={valuesTitle}
            className="min-h-control scroll-mt-16 cursor-pointer py-3 text-brand"
          >
            {plan.sameAmount
              ? "Cambiar fechas o valores (opcional)"
              : "2. Valores de tus cuotas"}
          </summary>
          {!plan.sameAmount && (
            <>
              <p className="text-subtle">
                Elige una cuota y escribe su valor. Para asignar el mismo valor
                a varias, selecciona «Varias cuotas a la vez».
              </p>
              <SelectField
                label="¿Qué valores quieres cambiar?"
                value={editMode}
                onValueChange={setEditMode}
                options={[
                  { value: "one", label: "Una cuota" },
                  { value: "range", label: "Varias cuotas a la vez" },
                ]}
              />
            </>
          )}
          {(editMode === "one" || plan.sameAmount) && row ? (
            <>
              <SelectField
                label="Selecciona la cuota"
                value={String(index)}
                onValueChange={(value) => setSelected(Number(value))}
                options={rows.map((item, i) => ({
                  value: String(i),
                  label: `Cuota ${i + 1} · ${formatMoney(item.remainingCents)} · ${validDate(item.date) ? dateLabel(item.date) : "Fecha por definir"}`,
                }))}
              />
              {!plan.sameAmount && (
                <MoneyInput
                  label={`Valor de la cuota ${index + 1}`}
                  valueCents={row.remainingCents}
                  onValueChange={(amountCents) =>
                    onChange(
                      rows.map((item, i) =>
                        i === index
                          ? {
                              ...item,
                              remainingCents: amountCents ?? 0,
                              originalCents: amountCents ?? 0,
                            }
                          : item,
                      ),
                      plan,
                    )
                  }
                />
              )}
              <details>
                <summary className="min-h-control cursor-pointer py-3 text-brand">
                  Cambiar fecha (opcional)
                </summary>
                <TextField
                  label="Fecha de la cuota elegida"
                  type="date"
                  value={row.date}
                  required
                  onChange={(e) =>
                    onChange(
                      rows.map((item, i) =>
                        i === index ? { ...item, date: e.target.value } : item,
                      ),
                      plan,
                    )
                  }
                />
              </details>
            </>
          ) : !plan.sameAmount ? (
            <>
              <TextField
                label="Desde la cuota"
                type="number"
                min={1}
                max={rows.length}
                value={from || ""}
                onChange={(e) => setFrom(Number(e.target.value))}
              />
              <TextField
                label="Hasta la cuota"
                type="number"
                min={from || 1}
                max={rows.length}
                value={to || ""}
                onChange={(e) => setTo(Number(e.target.value))}
              />
              <MoneyInput
                label="Valor para estas cuotas"
                valueCents={batchAmount}
                onValueChange={setBatchAmount}
              />
            </>
          ) : (
            <p className="text-caption text-subtle">
              Puedes elegir valores diferentes en el primer paso.
            </p>
          )}
          {plan.sameAmount && (
            <Button
              variant="quiet"
              onClick={() => {
                onChange(rows, { ...plan, sameAmount: false });
                setValuesOpen(true);
              }}
            >
              Cambiar los valores de las cuotas
            </Button>
          )}
          {!configurationOpen && error && (
            <Notice title="Revisa las cuotas" tone="error">
              {error}
            </Notice>
          )}
          <p className="text-caption text-subtle">
            Los cambios quedan en tu borrador. Al terminar puedes revisar el
            compromiso antes de guardarlo.
          </p>
        </details>
      )}
      {prepared && <InstallmentSummary rows={rows} />}
      {(configurationOpen || valuesOpen) && (
        <footer className="space-y-3 border-t border-line pt-4">
          <p className="text-caption text-subtle">
            Acciones de cuotas · solo modifican este borrador.
          </p>
          {configurationOpen && (
            <>
              <Button variant="secondary" onClick={prepare}>
                {plan.sameAmount
                  ? `Generar ${plan.count || "las"} cuotas`
                  : "Definir valores diferentes"}
              </Button>
            </>
          )}
          {!configurationOpen &&
            valuesOpen &&
            !plan.sameAmount &&
            editMode === "range" && (
              <>
                <div>
                  <Button
                    className="w-full sm:w-auto"
                    variant="secondary"
                    onClick={() => {
                      if (
                        !Number.isInteger(from) ||
                        !Number.isInteger(to) ||
                        from < 1 ||
                        to < from ||
                        to > rows.length ||
                        !withinLimit(batchAmount) ||
                        batchAmount === 0
                      ) {
                        setError(
                          "Revisa desde qué cuota, hasta cuál y el valor que quieres asignarles.",
                        );
                        return;
                      }
                      onChange(
                        rows.map((item, i) =>
                          i >= from - 1 && i < to
                            ? {
                                ...item,
                                remainingCents: batchAmount,
                                originalCents: batchAmount,
                              }
                            : item,
                        ),
                        plan,
                      );
                      setError("");
                    }}
                  >
                    Aplicar a estas cuotas
                  </Button>
                </div>
              </>
            )}
          {!configurationOpen && valuesOpen && (
            <>
              {!plan.sameAmount && (
                <div>
                  <Button
                    className="w-full sm:w-auto"
                    variant="secondary"
                    onClick={() => {
                      if (
                        rows.some(
                          (row) =>
                            !withinLimit(row.remainingCents) ||
                            row.remainingCents === 0 ||
                            !validDate(row.date),
                        )
                      ) {
                        setError(
                          "Cada cuota necesita una fecha válida y un valor mayor que $0.",
                        );
                        return;
                      }
                      setError("");
                      setValuesOpen(false);
                      valuesTitle.current?.focus({ preventScroll: true });
                    }}
                  >
                    Listo con los valores
                  </Button>
                </div>
              )}
            </>
          )}
        </footer>
      )}
    </section>
  );
}
