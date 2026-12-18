import { localToday, validDate, withinLimit, type DemoState } from "./demo-finance";
import { trackedCommand } from "./finance-command";

export type PaymentNote = { id: string; commitmentId: string; date: string; amountCents: number | null; note: string; alreadyIncluded: boolean; draftId: string };

export function paymentNoteTotal(state: DemoState, commitmentId: string) {
  return state.records.filter(r => r.kind === "payment_note" && r.status !== "corrected")
    .reduce((total, record) => total + (record.applications?.find(a => a.commitmentId === commitmentId)?.amountCents ?? 0), 0);
}

export const recordPaymentNote = trackedCommand("recordPaymentNote", (state: DemoState, input: PaymentNote, revision: number): DemoState => {
  if (state.revision !== revision) throw new Error("Los datos cambiaron. Vuelve a revisar el antecedente.");
  const commitment = state.commitments.find(c => c.id === input.commitmentId);
  if (!commitment || !validDate(input.date) || input.date > localToday() || !withinLimit(input.amountCents) || input.amountCents === 0 || input.alreadyIncluded !== true || typeof input.note !== "string" || input.note.length > 200)
    throw new Error("Revisa fecha, importe y confirma que este pago ya está incluido en tus saldos.");
  if (state.records.some(r => r.id === input.id)) throw new Error("Este antecedente ya está registrado. Consulta el historial.");
  if (state.draft?.allocations?.length) throw new Error("El borrador está repartido entre varios compromisos. Conserva ese reparto o vuelve para dejar un solo compromiso antes de guardar un antecedente.");
  if (state.draft && (state.draft.id !== input.draftId || state.draft.commitmentId !== input.commitmentId))
    throw new Error("Hay otro pago en borrador. Consérvalo o descártalo antes de continuar.");
  return { ...state, draft: null, forms: { ...state.forms, [`payment-note-${input.commitmentId}`]: undefined }, records: [...state.records, {
    id: input.id, kind: "payment_note", accountId: "none", account: "Sin afectar saldos", date: input.date,
    commitment: commitment.name, amountCents: input.amountCents, beforeCents: 0, afterCents: 0, shortageCents: 0,
    applications: [{ commitmentId: commitment.id, name: commitment.name, amountCents: input.amountCents, detail: "Antecedente informativo ya incluido en los saldos." }],
    detail: `Antecedente informativo. Este pago ya estaba incluido: no cambió cuentas, capital, cuotas ni reservas. Desglose no informado.${input.note ? ` Nota: ${input.note}` : ""}`,
  }] };
});
