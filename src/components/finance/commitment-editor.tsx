"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useDemo } from "./demo-provider";
import { useDemoForm } from "./use-demo-form";
import { useViewScroll } from "./use-view-scroll";
import { quietLink } from "./finance-workspace";
import { BackControl } from "@/components/ui/back-control";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { MoneyInput } from "@/components/ui/money-input";
import { SelectField } from "@/components/ui/select-field";
import { Notice } from "@/components/ui/notice";
import { Summary } from "@/components/ui/summary";
import {
  hasInterest,
  dateLabel,
  kindLabel,
  paymentBehaviorLabel,
  localToday,
  type Commitment,
} from "@/lib/demo-finance";
import { saveCommitment } from "@/lib/demo-operations";
import type { Schedule } from "@/lib/demo-schedule";
import { formatMoney } from "@/lib/money";
import {
  defaultInstallmentPlan,
  frequencyLabel,
} from "@/lib/demo-installments";
import { InstallmentPlanner } from "./installment-planner";
import { InstallmentSummary } from "./installment-summary";
import { InstallmentBreakdownEditor } from "./installment-breakdown-editor";
import { CounterpartPicker } from "./counterpart-picker";
import { InterestRateFields } from "./interest-rate-fields";
import { rateLabel } from "@/lib/commitment-interest";
import { CommitmentTypePicker } from "./commitment-type-picker";

export function CommitmentEditor({ id }: { id?: string }) {
  const { state, update } = useDemo();
  const router = useRouter();
  const existing = state.commitments.find((c) => c.id === id);
  const [newId] = useState(() => id ?? crypto.randomUUID());
  const today = localToday();
  const [form, change] = useDemoForm(
    id ? `commitment-${id}` : "commitment-new",
    existing ??
      ({
        id: newId,
        name: "",
        kind: "debt",
        typeName: "",
        pinned: false,
        interestBearing: false,
        capitalCents: 0,
        pendingBreakdownCents: 0,
        accumulatedCents: 0,
        goalCents: null,
        disbursedCents: 0,
        counterpartId: "",
        reminder: "inherit",
        reminderDays: 2,
        installments: [{ date: today, remainingCents: 0, originalCents: 0 }],
        schedule: {
          mode: "once",
          start: today,
          end: null,
          days: [5],
          amountCents: 0,
          exceptions: [],
        },
      } as Commitment),
  );
  const [review, setReview] = useState(false);
  useViewScroll(review);
  const [error, setError] = useState("");
  const [reviewRevision, setReviewRevision] = useState(-1);
  const schedule: Schedule = form.schedule ?? {
    mode: "explicit",
    start: form.installments[0]?.date ?? today,
    end: null,
    days: [],
    amountCents: 0,
    exceptions: [],
  };
  const setSchedule = (patch: Partial<Schedule>) =>
    change({ schedule: { ...schedule, ...patch } });
  const clearPlannedInterest = () => ({
    installments: form.installments.map((row) => ({
      ...row,
      plannedBreakdown: undefined,
    })),
    schedule: { ...schedule, plannedBreakdown: undefined },
  });
  const locked =
    !!existing &&
    state.records.some(
      (r) =>
        (r.kind === "payment" || r.kind === "adjustment") &&
        r.status !== "corrected" &&
        (r.applications?.some((a) => a.commitmentId === existing.id) ||
          (!r.applications && r.commitment === existing.name)),
    );
  if (id && !existing)
    return (
      <>
        <h1 className="font-title text-title">Compromiso no encontrado</h1>
        <Link href="/compromisos" className={quietLink}>
          Volver
        </Link>
      </>
    );
  if (review)
    return (
      <>
        <BackControl
          label="Volver a los datos"
          onBack={() => setReview(false)}
        />
        <h1 className="font-title text-title">Revisa tu compromiso.</h1>
        <Summary
          label="Compromiso por guardar"
          items={[
            { label: "Nombre", value: form.name },
            { label: "Tipo", value: kindLabel(form) },
            { label: "Al registrar un pago", value: paymentBehaviorLabel(form) },
            {
              label: "Modalidad",
              value: hasInterest(form) ? "Con intereses" : "Sin intereses",
            },
            {
              label: "Programación",
              value:
                schedule.mode === "recurring"
                  ? `Días ${schedule.days.join(", ")} de cada mes · ${formatMoney(schedule.amountCents)}${schedule.end ? ` · hasta ${schedule.end}` : " · sin fin"}`
                  : `${form.installments.length} cuota(s)${schedule.plan ? ` · ${frequencyLabel[schedule.plan.frequency]}` : ""}`,
            },
            { label: "Excepciones", value: schedule.exceptions.length },
            {
              label: "A quién pagas",
              value:
                state.counterparts.find((c) => c.id === form.counterpartId)
                  ?.name ?? "Sin contraparte",
            },
            ...(form.counterpartId
              ? [
                  {
                    label: "Datos de pago",
                    value:
                      state.counterparts.find(
                        (c) => c.id === form.counterpartId,
                      )?.reference ?? "",
                  },
                ]
              : []),
            ...(hasInterest(form)
              ? [
                  {
                    label: "Capital registrado",
                    value: formatMoney(form.capitalCents),
                  },
                  { label: "Tasa", value: rateLabel(form.interestRates?.at(-1)) },
                  { label: "Aplica desde", value: dateLabel(form.interestRates?.at(-1)?.effectiveFrom ?? today) },
                ]
              : []),
            ...(form.kind === "saving"
              ? [
                  {
                    label: "Acumulado inicial",
                    value: formatMoney(form.accumulatedCents ?? 0),
                  },
                  {
                    label: "Meta",
                    value:
                      form.goalCents === null || form.goalCents === undefined
                        ? "Sin meta"
                        : formatMoney(form.goalCents),
                  },
                ]
              : []),
          ]}
        />
        {schedule.mode !== "recurring" && (
          <InstallmentSummary rows={form.installments} />
        )}
        {schedule.mode === "recurring" && (
          <>
            {hasInterest(form) &&
              (schedule.plannedBreakdown ? (
                <Summary
                  label="Desglose habitual previsto"
                  items={[
                    {
                      label: "Capital previsto por cuota",
                      value: formatMoney(
                        schedule.plannedBreakdown.capitalCents ?? 0,
                      ),
                    },
                    {
                      label: "Intereses previstos por cuota",
                      value: formatMoney(
                        schedule.plannedBreakdown.interestCents ?? 0,
                      ),
                    },
                    {
                      label: "Seguros y cargos previstos por cuota",
                      value: formatMoney(
                        schedule.plannedBreakdown.chargesCents ?? 0,
                      ),
                    },
                  ]}
                />
              ) : (
                <p className="text-subtle">
                  Desglose habitual por definir al registrar el pago.
                </p>
              ))}
            <p>
              Desde {dateLabel(schedule.start)}
              {schedule.end
                ? ` hasta ${dateLabel(schedule.end)}`
                : ", sin fecha final"}
              .
            </p>
            {schedule.exceptions.map((e) => (
              <p key={e.date} className="text-subtle">
                {dateLabel(e.date)}:{" "}
                {e.skip
                  ? "Aporte omitido"
                  : `${e.movedTo ? `Se mueve al ${dateLabel(e.movedTo)}. ` : ""}${e.amountCents === null ? "Importe habitual" : formatMoney(e.amountCents)}`}
              </p>
            ))}
          </>
        )}
        {error && (
          <Notice title="No se guardó" tone="error">
            {error}
          </Notice>
        )}
        <Button
          disabled={reviewRevision !== state.revision}
          onClick={async () => {
            if (
              await update((current) => {
                if (current.revision !== reviewRevision)
                  throw new Error(
                    "Los datos cambiaron; vuelve a revisar el compromiso.",
                  );
                return saveCommitment(current, form);
              })
            )
              router.push(`/compromisos/${form.id}`);
          }}
        >
          Confirmar compromiso
        </Button>
        {reviewRevision !== state.revision && (
          <Notice title="Los datos cambiaron">
            Vuelve a los datos y revisa nuevamente.
          </Notice>
        )}
      </>
    );
  return (
    <>
      <BackControl
        href={id ? `/compromisos/${id}` : "/compromisos"}
        label={id ? "Volver al compromiso" : "Volver a Compromisos"}
      />
      <h1 className="font-title text-title">
        {existing ? "Editar compromiso" : "Un nuevo compromiso."}
      </h1>
      <p className="text-subtle">
        Lo que escribas se conserva como borrador. Se guarda al confirmar.
      </p>
      <form
        className="space-y-6"
        onSubmit={(event) => {
          event.preventDefault();
          try {
            const typeDraft = state.forms[`commitment-type-${form.id}`] as { editing?: boolean } | undefined;
            if (typeDraft?.editing) throw new Error("Guarda o cancela la edición del tipo antes de revisar el compromiso.");
            const counterpartDraft = state.forms[`counterpart-${form.id}`] as
              | { editing?: boolean }
              | undefined;
            if (counterpartDraft?.editing)
              throw new Error(
                "Guarda o cancela la edición de la contraparte antes de revisar.",
              );
            saveCommitment(state, form);
            setError("");
            setReviewRevision(state.revision);
            setReview(true);
          } catch (e) {
            setError((e as Error).message);
          }
        }}
      >
        <h2 className="font-subtitle text-subtitle font-medium">
          1. Datos del compromiso
        </h2>
        <TextField
          label="Nombre del compromiso"
          value={form.name}
          maxLength={80}
          required
          onChange={(e) => change({ name: e.target.value })}
        />
        <label className="flex min-h-control items-center gap-3">
          <input
            type="checkbox"
            className="size-5 accent-brand"
            checked={form.pinned}
            onChange={(e) => change({ pinned: e.target.checked })}
          />
          Fijar en Inicio
        </label>
        <CommitmentTypePicker commitmentId={form.id} typeId={form.typeId} typeName={form.typeName} onSelect={change} />
        {locked && (
          <Notice title="Este compromiso ya tiene pagos">
            Puedes editar el nombre, el tipo, la meta, los datos de pago y los avisos.
            Las cuotas y su modalidad se conservan para respetar el historial;
            los pagos se corrigen desde el historial.
            Para cambiar la tasa o verificar el capital, usa los ajustes del detalle del compromiso.
          </Notice>
        )}
        <fieldset disabled={locked} className="min-w-0 space-y-6">
          <legend className="sr-only">Modalidad y programación</legend>
          <SelectField
            label="¿Qué debe hacer cada pago?"
            hint="Esta regla es independiente del nombre del tipo. Así sabemos cómo actualizar los importes."
            value={form.kind === "bank" ? "debt" : form.kind}
            onValueChange={(kind) =>
              change({
                kind: kind as Commitment["kind"],
                interestBearing: kind === "debt" && hasInterest(form) && ["debt", "bank"].includes(form.kind),
                ...(kind !== "debt" || !["debt", "bank"].includes(form.kind) ? { ...clearPlannedInterest(), interestRates: undefined } : {}),
              })
            }
            options={[
              { value: "debt", label: "Reducir una deuda" },
              { value: "chain", label: "Cubrir cuotas o aportes" },
              { value: "saving", label: "Acumular dinero" },
            ]}
          />
          <h2 className="font-subtitle text-subtitle font-medium">
            2. Cuotas e intereses
          </h2>
          {["debt", "bank"].includes(form.kind) && (
            <>
              <label className="flex min-h-control items-center gap-3">
                <input
                  type="checkbox"
                  className="size-5 accent-brand"
                  checked={hasInterest(form)}
                  onChange={(e) =>
                    change({
                      kind: form.kind === "bank" ? "debt" : form.kind,
                      interestBearing: e.target.checked,
                      ...(!e.target.checked ? { ...clearPlannedInterest(), interestRates: undefined } : {}),
                    })
                  }
                />
                Tiene intereses y cargos
              </label>
              {hasInterest(form) ? (
                <MoneyInput
                  hint="El capital que aún debes, sin incluir intereses ni cargos. Con una tasa calcularemos la distribución estimada del pago."
                  label="Capital pendiente"
                  valueCents={form.capitalCents}
                  onValueChange={(cents) =>
                    change({ capitalCents: cents ?? 0 })
                  }
                />
              ) : (
                <p className="text-caption text-subtle">
                  El pendiente sin intereses se calcula a partir de las cuotas
                  que programes.
                </p>
              )}
            </>
          )}
          {hasInterest(form) && <InterestRateFields
            value={form.interestRates?.at(-1) ?? { percent: null, period: "monthly", effectiveFrom: today }}
            onChange={rate => change({ interestRates: [rate] })} />}
          {form.kind === "saving" && (
            <MoneyInput
              label="Acumulado inicial"
              valueCents={form.accumulatedCents ?? 0}
              onValueChange={(cents) =>
                change({ accumulatedCents: cents ?? 0 })
              }
            />
          )}
          <SelectField
            label="¿Cómo se repite?"
            value={schedule.unknownCount ? "unknown" : schedule.mode}
            onValueChange={(mode) => {
              change({
                schedule: {
                  ...schedule,
                  mode: mode === "unknown" ? "recurring" : mode as Schedule["mode"],
                  unknownCount: mode === "unknown",
                  ...(mode === "unknown" ? { days: [Number(schedule.start.slice(8, 10))], end: null } : {}),
                  plan:
                    mode === "explicit"
                      ? (schedule.plan ??
                        defaultInstallmentPlan(form.installments))
                      : undefined,
                  end: mode === "recurring" ? schedule.end : null,
                },
                ...(mode === "once"
                  ? {
                      installments: [
                        form.installments[0] ?? {
                          date: today,
                          remainingCents: 0,
                          originalCents: 0,
                        },
                      ],
                    }
                  : {}),
              });
            }}
            options={[
              { value: "once", label: "Un solo pago" },
              {
                value: "explicit",
                label: "Cuotas programadas · número y frecuencia",
              },
              { value: "recurring", label: "Varios días de cada mes" },
              ...(hasInterest(form) ? [{ value: "unknown", label: "Cuota mensual · no sé cuántas faltan" }] : []),
            ]}
          />
          {schedule.mode === "recurring" ? (
            <>
              <TextField
                label="Fecha inicial"
                type="date"
                value={schedule.start}
                required
                onChange={(e) => setSchedule({ start: e.target.value, ...(schedule.unknownCount ? { days: [Number(e.target.value.slice(8, 10))] } : {}) })}
              />
              <MoneyInput
                label={schedule.unknownCount ? "Importe habitual de la cuota" : "Importe de cada aporte"}
                valueCents={schedule.amountCents}
                onValueChange={(cents) =>
                  setSchedule({ amountCents: cents ?? 0 })
                }
              />
              {!schedule.unknownCount && <fieldset className="space-y-3">
                <legend className="font-medium">Días del mes</legend>
                <div className="grid grid-cols-7 gap-1">
                  {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => (
                    <label
                      key={day}
                      className="flex min-h-control items-center justify-center gap-1 rounded-field bg-secondary text-caption"
                    >
                      <input
                        type="checkbox"
                        className="accent-brand"
                        checked={schedule.days.includes(day)}
                        onChange={(e) =>
                          setSchedule({
                            days: e.target.checked
                              ? [...schedule.days, day].sort((a, b) => a - b)
                              : schedule.days.filter((d) => d !== day),
                          })
                        }
                      />
                      {day}
                    </label>
                  ))}
                </div>
                <p className="text-caption text-subtle">
                  Si un mes no tiene ese día, se usa su último día. Sin fecha
                  final, se proyectan los próximos 12 meses y se amplían al
                  continuar.
                </p>
              </fieldset>}
              {schedule.unknownCount ? <p className="text-caption text-subtle">Proyectamos una cuota mensual desde la fecha inicial. No necesitas saber cuántas faltan; el capital pendiente es tu deuda, no la suma de esta proyección.</p> : <TextField
                label="Fecha final (opcional)"
                type="date"
                value={schedule.end ?? ""}
                onChange={(e) => setSchedule({ end: e.target.value || null })}
              />}
              <section className="space-y-4" aria-label="Excepciones">
                <h2 className="font-medium">Excepciones</h2>
                {schedule.exceptions.map((exception, index) => (
                  <div
                    key={index}
                    className="space-y-3 rounded-field border border-line p-3"
                  >
                    <TextField
                      label={`Fecha original de excepción ${index + 1}`}
                      type="date"
                      value={exception.date}
                      required
                      onChange={(e) =>
                        setSchedule({
                          exceptions: schedule.exceptions.map((x, i) =>
                            i === index ? { ...x, date: e.target.value } : x,
                          ),
                        })
                      }
                    />
                    <label className="flex min-h-control items-center gap-3">
                      <input
                        type="checkbox"
                        checked={exception.skip}
                        onChange={(e) =>
                          setSchedule({
                            exceptions: schedule.exceptions.map((x, i) =>
                              i === index
                                ? { ...x, skip: e.target.checked }
                                : x,
                            ),
                          })
                        }
                      />
                      Omitir este aporte
                    </label>
                    {!exception.skip && (
                      <>
                        <TextField
                          label={`Mover excepción ${index + 1} a (opcional)`}
                          type="date"
                          value={exception.movedTo ?? ""}
                          onChange={(e) =>
                            setSchedule({
                              exceptions: schedule.exceptions.map((x, i) =>
                                i === index
                                  ? { ...x, movedTo: e.target.value || null }
                                  : x,
                              ),
                            })
                          }
                        />
                        <MoneyInput
                          label={`Importe distinto de excepción ${index + 1}`}
                          valueCents={exception.amountCents}
                          onValueChange={(cents) =>
                            setSchedule({
                              exceptions: schedule.exceptions.map((x, i) =>
                                i === index ? { ...x, amountCents: cents } : x,
                              ),
                            })
                          }
                          hint="Vacío conserva el importe habitual."
                        />
                      </>
                    )}
                    <Button
                      variant="quiet"
                      onClick={() =>
                        setSchedule({
                          exceptions: schedule.exceptions.filter(
                            (_, i) => i !== index,
                          ),
                        })
                      }
                    >
                      Quitar excepción {index + 1}
                    </Button>
                  </div>
                ))}
                <Button
                  variant="secondary"
                  onClick={() =>
                    setSchedule({
                      exceptions: [
                        ...schedule.exceptions,
                        {
                          date: schedule.start,
                          skip: true,
                          movedTo: null,
                          amountCents: null,
                        },
                      ],
                    })
                  }
                >
                  Añadir excepción
                </Button>
              </section>
            </>
          ) : schedule.mode === "explicit" ? (
            <InstallmentPlanner
              rows={form.installments}
              plan={schedule.plan}
              disabled={locked}
              onChange={(installments, plan) =>
                change({
                  installments,
                  schedule: { ...schedule, plan, start: plan.start, end: null },
                })
              }
            />
          ) : (
            <section className="space-y-4" aria-label="Pago único">
              <TextField
                label="Fecha de cuota 1"
                type="date"
                value={form.installments[0]?.date ?? today}
                required
                onChange={(e) =>
                  change({
                    installments: [
                      {
                        ...(form.installments[0] ?? {
                          remainingCents: 0,
                          originalCents: 0,
                        }),
                        date: e.target.value,
                      },
                    ],
                  })
                }
              />
              <MoneyInput
                label="Importe de cuota 1"
                valueCents={form.installments[0]?.remainingCents ?? 0}
                onValueChange={(cents) =>
                  change({
                    installments: [
                      {
                        date: form.installments[0]?.date ?? today,
                        remainingCents: cents ?? 0,
                        originalCents: cents ?? 0,
                      },
                    ],
                  })
                }
              />
            </section>
          )}
          {hasInterest(form) &&
            (schedule.mode !== "explicit" ||
              (schedule.plan?.appliedKey &&
                form.installments.length === schedule.plan.count)) && (
              <InstallmentBreakdownEditor
                recurring={schedule.mode === "recurring"}
                rows={
                  schedule.mode === "recurring"
                    ? [
                        {
                          date: schedule.start,
                          remainingCents: schedule.amountCents,
                          plannedBreakdown: schedule.plannedBreakdown,
                        },
                      ]
                    : form.installments
                }
                onChange={(installments) =>
                  schedule.mode === "recurring"
                    ? setSchedule({
                        plannedBreakdown: installments[0].plannedBreakdown,
                      })
                    : change({ installments })
                }
              />
            )}
        </fieldset>
        {form.kind === "saving" && (
          <MoneyInput
            label="Meta (opcional)"
            valueCents={form.goalCents ?? null}
            onValueChange={(cents) => change({ goalCents: cents })}
            hint="Puede quedar vacía: un ahorro no necesita fecha de fin ni meta."
          />
        )}
        <section aria-labelledby="counterpart-title" className="space-y-4">
          <h2
            id="counterpart-title"
            className="font-subtitle text-subtitle font-medium"
          >
            3. A quién pagas
          </h2>
          <CounterpartPicker
            commitmentId={form.id}
            selectedId={form.counterpartId}
            onSelect={(counterpartId) => change({ counterpartId })}
          />
        </section>
        <h2 className="font-subtitle text-subtitle font-medium">
          4. Avisos y revisión
        </h2>
        <SelectField
          label="Avisos de este compromiso"
          value={form.reminder ?? "inherit"}
          onValueChange={(reminder) =>
            change({ reminder: reminder as Commitment["reminder"] })
          }
          options={[
            { value: "inherit", label: "Usar los ajustes generales" },
            { value: "off", label: "Sin avisos de vencimiento" },
            { value: "custom", label: "Elegir anticipación propia" },
          ]}
        />
        {form.reminder === "custom" && (
          <TextField
            label="Días de anticipación"
            type="number"
            min={0}
            max={365}
            value={form.reminderDays ?? 2}
            onChange={(e) => change({ reminderDays: Number(e.target.value) })}
          />
        )}
        {error && (
          <Notice title="Revisa el compromiso" tone="error">
            {error}
          </Notice>
        )}
        <footer className="space-y-3 border-t border-line pt-6">
          <p className="text-caption text-subtle">
            El compromiso se guarda después de revisar y confirmar. Los datos de
            la contraparte se guardan por separado.
          </p>
          <Button type="submit" className="w-full sm:w-auto">
            Revisar compromiso
          </Button>
        </footer>
      </form>
    </>
  );
}
