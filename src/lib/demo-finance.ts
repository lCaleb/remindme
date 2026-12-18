import { emptyFinance } from "./empty-finance";
import { trackedCommand } from "./finance-command";
/** Reglas del recorrido local de fase 2; no es un contrato de persistencia del servidor. */
export type Account = {
  kind?: "bank" | "wallet" | "cash";
  id: string;
  name: string;
  balanceCents: number;
  updated: string;
  reconciled: boolean;
};
export const accountKinds = {
  bank: "Cuenta bancaria",
  wallet: "Billetera digital",
  cash: "Efectivo",
} as const;
export const accountKindLabel = (account: Account) =>
  account.kind ? accountKinds[account.kind] : "Cuenta sin tipo definido";
import { expandSchedule, type Schedule } from "./demo-schedule";
import { calculateInterest, validInterestState, type InterestRate, type PaymentBreakdown } from "./commitment-interest";
import { validDate, validAmount, withinLimit } from "./finance-validation";
import { accountAdjustmentForInclusion } from "./balance-reconciliation";
export { validDate, validAmount, withinLimit } from "./finance-validation";
export type PlannedBreakdown = {
  capitalCents: number | null;
  interestCents: number | null;
  chargesCents: number | null;
};
export type Installment = {
  plannedBreakdown?: PlannedBreakdown;
  date: string;
  remainingCents: number;
  originalCents?: number;
  occurrence?: string;
};
export type Commitment = {
  typeId?: string;
  interestRates?: InterestRate[];
  interestThrough?: string;
  unpaidInterestCents?: number;
  capitalEstimated?: boolean;
  id: string;
  name: string;
  kind: "chain" | "bank" | "debt" | "saving";
  typeName?: string;
  interestBearing?: boolean;
  accumulatedCents?: number;
  goalCents?: number | null;
  disbursedCents?: number;
  counterpartId?: string;
  schedule?: Schedule;
  reminder?: "inherit" | "off" | "custom";
  reminderDays?: number;
  pinned: boolean;
  capitalCents: number;
  pendingBreakdownCents: number;
  installments: Installment[];
};
export type Draft = {
  includedInAdjustmentId?: string;
  id: string;
  commitmentId: string;
  amountCents: number | null;
  source: string;
  date: string;
  note: string;
  savedAt: string;
  revision: number;
  bankMode: "pending" | "known" | "capital" | "auto";
  capitalCents: number | null;
  interestCents: number | null;
  chargesCents: number | null;
  capitalConfirmed: boolean;
  allocations?: PaymentPart[];
  editingId?: string;
  correctionReason?: string;
};
export type PaymentPart = Pick<
  Draft,
  | "commitmentId"
  | "amountCents"
  | "bankMode"
  | "capitalCents"
  | "interestCents"
  | "chargesCents"
  | "capitalConfirmed"
>;
export type Record = {
  adjustmentType?: "rate" | "capital";
  correction?: { rootPaymentId: string; settledOn: string; cashEffectId?: string; cashPreservedById?: string };
  linkedPaymentId?: string;
  targetAccountId?: string;
  targetBeforeCents?: number;
  targetAfterCents?: number;
  targetIncludedInAdjustmentId?: string;
  balanceScope?: "account";
  includedInAdjustmentId?: string;
  id: string;
  kind:
    | "payment"
    | "payment_note"
    | "adjustment"
    | "income"
    | "expense"
    | "transfer"
    | "disbursement";
  accountId?: string;
  category?: string;
  applications?: {
    commitmentId: string;
    name: string;
    amountCents: number;
    detail: string;
    breakdown?: PaymentBreakdown;
    coverage?: { date: string; amountCents: number }[];
    capitalPreservedById?: string;
  }[];
  status?: "active" | "corrected";
  correctsId?: string;
  correctionReason?: string;
  revision?: number;
  originalDraft?: Draft;
  before?: {
    accounts: Account[];
    commitments: Commitment[];
    reservations: Reservation[];
  };
  date: string;
  account: string;
  commitment: string;
  amountCents: number;
  beforeCents: number;
  afterCents: number;
  shortageCents: number;
  detail: string;
};
export type DemoState = {
  commitmentTypes: { id: string; name: string }[];
  version: 1;
  revision: number;
  accounts: Account[];
  commitments: Commitment[];
  records: Record[];
  draft: Draft | null;
  reservations: Reservation[];
  counterparts: Counterpart[];
  categories: string[];
  settings: {
    dueEnabled: boolean;
    dueDays: number;
    inactivityEnabled: boolean;
    inactivityDays: number;
    repeatDays: number;
  };
  forms: { [key: string]: unknown };
};
export type Reservation = {
  id: string;
  accountId: string;
  commitmentId: string;
  amountCents: number;
  date: string;
};
export type Counterpart = {
  id: string;
  name: string;
  bank: string;
  reference: string;
  notes: string;
};
export const hasInterest = (item: Commitment) =>
  item.kind === "bank" || item.interestBearing === true;
export const kindLabel = (item: Commitment) =>
  item.typeName || "Sin tipo";
export const paymentBehaviorLabel = (item: Commitment) =>
  item.kind === "saving" ? "Acumular dinero" : item.kind === "chain" ? "Cubrir cuotas o aportes" : "Reducir una deuda";
export const amountLabel = (item: Commitment) =>
  item.schedule?.mode === "recurring" &&
  !item.schedule.end &&
  !hasInterest(item) &&
  item.kind !== "saving"
    ? "Cuotas proyectadas"
    : item.kind === "saving"
      ? "Acumulado"
      : item.kind === "chain"
        ? "Aportes pendientes"
        : "Capital registrado";
export const commitmentAmount = (item: Commitment) =>
  item.kind === "saving"
    ? (item.accumulatedCents ?? 0)
    : item.kind === "chain"
      ? remaining(item)
      : item.capitalCents;
export const paymentPart = (part: PaymentPart): PaymentPart => ({
  commitmentId: part.commitmentId,
  amountCents: part.amountCents,
  bankMode: part.bankMode,
  capitalCents: part.capitalCents,
  interestCents: part.interestCents,
  chargesCents: part.chargesCents,
  capitalConfirmed: part.capitalConfirmed,
});
export const paymentParts = (draft: Draft): PaymentPart[] =>
  [draft, ...(draft.allocations ?? [])].map(paymentPart);
export const paymentTotal = (draft: Draft) =>
  paymentParts(draft).reduce((sum, part) => sum + (part.amountCents ?? 0), 0);
export const reserved = (state: DemoState, accountId?: string) =>
  state.reservations
    .filter((item) => !accountId || item.accountId === accountId)
    .reduce((sum, item) => sum + item.amountCents, 0);
export const available = (state: DemoState, accountId?: string) =>
  Math.max(
    0,
    (accountId
      ? (state.accounts.find((item) => item.id === accountId)?.balanceCents ??
        0)
      : balance(state)) - reserved(state, accountId),
  );

export const DEMO_KEY = "remindme.demo.v1";
export const localToday = (date = new Date()) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Bogota",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
export const dateLabel = (date: string) =>
  new Intl.DateTimeFormat("es-CO", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T12:00:00Z`));
export const remaining = (commitment: Commitment) =>
  commitment.installments.reduce(
    (total, item) => total + item.remainingCents,
    0,
  );
export const nextInstallment = (commitment: Commitment) =>
  commitment.installments.find((item) => item.remainingCents > 0);
export const balance = (state: DemoState) =>
  state.accounts.reduce((total, item) => total + item.balanceCents, 0);

export function newDraft(state: DemoState, commitmentId: string): Draft {
  const commitment = state.commitments.find((item) => item.id === commitmentId);
  if (!commitment) throw new Error("No encontramos el compromiso.");
  return {
    id: crypto.randomUUID(),
    commitmentId,
    amountCents:
      nextInstallment(commitment)?.remainingCents ??
      commitment.schedule?.amountCents ??
      0,
    source: "bank",
    date: localToday(),
    note: "",
    savedAt: new Date().toISOString(),
    revision: state.revision,
    bankMode: hasInterest(commitment) ? "auto" : "pending",
    capitalCents: 0,
    interestCents: 0,
    chargesCents: 0,
    capitalConfirmed: false,
  };
}

export function paymentError(state: DemoState, draft: Draft): string | null {
  if (draft.includedInAdjustmentId) {
    try {
      accountAdjustmentForInclusion(state, draft.source, draft.date, draft.includedInAdjustmentId);
    } catch (err) { return (err as Error).message; }
  }
  if (draft.editingId) {
    const original = state.records.find((item) => item.id === draft.editingId);
    if (
      !original?.before ||
      original.status === "corrected" ||
      original.correction ||
      original.revision !== state.revision
    )
      return "Hay cambios posteriores al pago original. No se puede sustituir sin revisar esos movimientos; el original permanece confirmado.";
    if ((original.includedInAdjustmentId || draft.includedInAdjustmentId) &&
      (original.includedInAdjustmentId !== draft.includedInAdjustmentId || original.accountId !== draft.source))
      return "Esta corrección debe conservar la cuenta y el saldo real que ya incluía el pago.";
    if (!draft.correctionReason?.trim())
      return "Indica el motivo de la corrección.";
  }
  const total = paymentTotal(draft);
  if (!withinLimit(total) || total === 0) return "Revisa el total del pago.";
  const parts = paymentParts(draft);
  if (new Set(parts.map((item) => item.commitmentId)).size !== parts.length)
    return "Un compromiso solo puede aparecer una vez en el reparto.";
  const base = paymentBase(state, draft);
  for (const part of parts) {
    const message = singlePaymentError(base, {
      ...draft,
      ...part,
      allocations: undefined,
    });
    if (message) return message;
  }
  return null;
}

function singlePaymentError(state: DemoState, draft: Draft): string | null {
  const commitment = state.commitments.find(
    (item) => item.id === draft.commitmentId,
  );
  if (!commitment) return "El compromiso ya no está disponible.";
  if (!withinLimit(draft.amountCents) || draft.amountCents === 0)
    return "Escribe un importe mayor que $0 (máximo $10.000.000.000).";
  if (!validDate(draft.date) || draft.date > localToday())
    return "Revisa la fecha: el pago debe haberse realizado ya.";
  if (
    draft.source !== "none" &&
    !state.accounts.some((item) => item.id === draft.source)
  )
    return "Elige una cuenta disponible o registra sin descontar saldos.";
  if (draft.revision !== state.revision)
    return "Los saldos cambiaron. Vuelve a revisar los datos del pago.";
  const planned = expandForPayment(commitment, draft.amountCents);
  if (
    !hasInterest(commitment) &&
    commitment.kind !== "saving" &&
    draft.amountCents > remaining(planned)
  )
    return "El importe supera las cuotas o aportes pendientes de este compromiso.";
  if (hasInterest(commitment)) {
    if (draft.bankMode === "auto") {
      const calculation = calculateInterest(commitment, draft, draft.date);
      if (calculation.error) return calculation.error;
    }
    if (commitment.interestThrough && draft.date < commitment.interestThrough)
      return "La fecha es anterior al último cálculo de intereses. Conserva el historial y corrige el pago correspondiente primero.";
    if (
      draft.bankMode === "pending" &&
      !withinLimit(commitment.pendingBreakdownCents + draft.amountCents)
    )
      return "El total por conciliar supera el límite de la aplicación.";
    if (draft.bankMode === "known") {
      if (
        ![draft.capitalCents, draft.interestCents, draft.chargesCents].every(
          withinLimit,
        )
      )
        return "Completa capital, intereses y cargos; puedes indicar $0.";
      if (
        draft.capitalCents! + draft.interestCents! + draft.chargesCents! !==
        draft.amountCents
      )
        return "El capital, los intereses y los cargos deben sumar el importe del pago.";
    }
    const capital =
      draft.bankMode === "capital"
        ? draft.amountCents
        : draft.bankMode === "known"
          ? draft.capitalCents!
          : draft.bankMode === "auto"
            ? calculateInterest(commitment, draft, draft.date).capitalCents ?? 0
            : 0;
    if (capital > commitment.capitalCents)
      return "El abono supera el capital pendiente registrado.";
    if (draft.bankMode === "capital" && !draft.capitalConfirmed)
      return "Confirma que el banco aplicó este importe a capital.";
  }
  if (
    commitment.kind === "saving" &&
    !withinLimit((commitment.accumulatedCents ?? 0) + draft.amountCents)
  )
    return "El acumulado superaría el límite de la aplicación.";
  return null;
}

export function applyInstallments(rows: Installment[], cents: number) {
  let rest = cents;
  return rows.map((row) => {
    const used = Math.min(rest, row.remainingCents);
    rest -= used;
    return { ...row, remainingCents: row.remainingCents - used };
  });
}

export function paymentPreview(commitment: Commitment, draft: Draft, asOf = localToday()) {
  const cents = draft.amountCents ?? 0;
  commitment = expandForPayment(
    commitment,
    cents +
      (commitment.schedule?.mode === "recurring" && !commitment.schedule.end
        ? commitment.schedule.amountCents
        : 0),
    asOf,
  );
  if (!hasInterest(commitment))
    return {
      installments: applyInstallments(commitment.installments, cents),
      capitalCents:
        commitment.kind === "debt"
          ? Math.max(0, commitment.capitalCents - cents)
          : commitment.capitalCents,
      accumulatedCents:
        (commitment.accumulatedCents ?? 0) +
        (commitment.kind === "saving" ? cents : 0),
    };
  const automatic = draft.bankMode === "auto" ? calculateInterest(commitment, draft, draft.date) : null;
  const capitalCents = commitment.capitalCents - (draft.bankMode === "capital" ? cents : draft.bankMode === "known" ? draft.capitalCents ?? 0 : automatic?.capitalCents ?? 0);
  const accrued = calculateInterest(commitment, { ...draft, amountCents: 0, chargesCents: 0 }, draft.date);
  return {
    installments:
      capitalCents === 0
        ? commitment.installments.map(row => ({ ...row, remainingCents: 0 }))
        : draft.bankMode === "capital"
        ? commitment.installments
        : applyInstallments(commitment.installments, cents),
    capitalCents,
    ...(automatic && !automatic.error ? {
      interestThrough: automatic.through,
      unpaidInterestCents: automatic.unpaidInterestCents,
      capitalEstimated: true,
    } : draft.bankMode === "known" || draft.bankMode === "capital" ? {
      interestThrough: draft.date,
      unpaidInterestCents: Math.max(0, accrued.unpaidInterestCents - (draft.bankMode === "known" ? draft.interestCents ?? 0 : 0)),
    } : {}),
  };
}

export function expandForPayment(commitment: Commitment, cents: number, asOf = localToday()) {
  let result = expandSchedule(commitment, asOf);
  if (commitment.schedule?.mode === "recurring" && !commitment.schedule.end) {
    // Horizonte suficiente para el anticipo, sin convertir una recurrencia en deuda infinita.
    for (let year = 1; year <= 100 && remaining(result) < cents; year++) {
      const end = `${Number(asOf.slice(0, 4)) + year}-12-31`;
      result = expandSchedule(result, end);
    }
  }
  return result;
}

/** Exact quota allocation, so correcting one payment never restores a whole snapshot. */
export function paymentCoverage(commitment: Commitment, draft: Draft, asOf = localToday()) {
  const after = paymentPreview(commitment, draft, asOf);
  const before = expandForPayment(commitment, (draft.amountCents ?? 0) +
    (commitment.schedule?.mode === "recurring" && !commitment.schedule.end ? commitment.schedule.amountCents : 0), asOf);
  return before.installments.map(row => ({ date: row.date, amountCents: row.remainingCents -
    (after.installments.find(next => next.date === row.date)?.remainingCents ?? row.remainingCents) })).filter(row => row.amountCents > 0);
}

export function paymentBase(state: DemoState, draft: Draft): DemoState {
  const original = draft.editingId
    ? state.records.find((item) => item.id === draft.editingId)
    : undefined;
  return original?.before ? { ...state, ...original.before } : state;
}

function beginCorrectionImpl(state: DemoState, recordId: string): DemoState {
  if (state.draft)
    throw new Error(
      "Termina o descarta el borrador actual antes de corregir otro pago.",
    );
  const record = state.records.find((item) => item.id === recordId);
  if (
    !record?.before ||
    !record.originalDraft ||
    record.correction ||
    record.revision !== state.revision ||
    record.status === "corrected"
  )
    throw new Error(
      "El pago tiene cambios posteriores o no dispone de una revisión reversible. El original se conserva.",
    );
  return {
    ...state,
    draft: {
      ...record.originalDraft,
      id: crypto.randomUUID(),
      editingId: recordId,
      correctionReason: "",
      revision: state.revision,
      savedAt: new Date().toISOString(),
    },
  };
}

function confirmPaymentImpl(
  state: DemoState,
  allowZero: boolean,
): DemoState {
  const draft = state.draft;
  if (!draft || state.records.some((item) => item.id === draft.id))
    return state;
  const error = paymentError(state, draft);
  if (error) throw new Error(error);
  const base = paymentBase(state, draft);
  const cents = paymentTotal(draft);
  const account = base.accounts.find((item) => item.id === draft.source);
  const included = !!draft.includedInAdjustmentId;
  const shortage = account && !included ? Math.max(0, cents - account.balanceCents) : 0;
  if (shortage > 0 && !allowZero)
    throw new Error("Actualiza el saldo o elige continuar dejándolo en $0.");
  const parts = paymentParts(draft);
  const applications = parts.map((part) => {
    const item = base.commitments.find(
      (item) => item.id === part.commitmentId,
    )!;
    const detail =
      item.kind === "saving"
        ? "Aporte al ahorro; aumenta el acumulado."
        : !hasInterest(item)
          ? "Abono aplicado a las cuotas más antiguas y después a las futuras."
          : part.bankMode === "auto"
            ? "Capital e intereses estimados automáticamente; puedes verificar el saldo con tu banco."
          : part.bankMode === "pending"
            ? "Desglose por conciliar. No se redujo el capital registrado."
            : part.bankMode === "capital"
              ? "Abono extraordinario a capital confirmado; no cubre cuotas."
              : "Cuota registrada con desglose de capital, intereses y cargos.";
    return {
      commitmentId: item.id,
      name: item.name,
      amountCents: part.amountCents!,
      coverage: paymentCoverage(item, { ...draft, ...part }),
      detail,
      breakdown: hasInterest(item)
        ? part.bankMode === "auto"
          ? (() => { const c = calculateInterest(item, part, draft.date); return { capitalCents: c.capitalCents, interestCents: c.interestCents, chargesCents: c.chargesCents, estimated: true }; })()
          : part.bankMode === "known"
            ? { capitalCents: part.capitalCents, interestCents: part.interestCents, chargesCents: part.chargesCents, estimated: false }
            : part.bankMode === "capital"
              ? { capitalCents: part.amountCents, interestCents: 0, chargesCents: 0, estimated: false }
              : undefined
        : item.kind === "saving" ? undefined : { capitalCents: part.amountCents, interestCents: 0, chargesCents: 0, estimated: false },
    };
  });
  let reservations = base.reservations;
  for (const part of parts) {
    let rest = part.amountCents!;
    reservations = reservations
      .map((item) => {
        if (item.commitmentId !== part.commitmentId) return item;
        const freed = Math.min(rest, item.amountCents);
        rest -= freed;
        return { ...item, amountCents: item.amountCents - freed };
      })
      .filter((item) => item.amountCents > 0);
  }
  const detail = applications
    .map((item) => `${item.name}: ${item.detail}`)
    .join(" ");
  return {
    ...state,
    revision: state.revision + 1,
    draft: null,
    reservations,
    accounts: base.accounts.map((item) =>
      item.id === draft.source && !included
        ? {
            ...item,
            balanceCents: Math.max(0, item.balanceCents - cents),
            reconciled: shortage === 0 && item.reconciled,
          }
        : item,
    ),
    commitments: base.commitments.map((item) => {
      const part = parts.find((part) => part.commitmentId === item.id);
      return part
        ? {
            ...item,
            ...paymentPreview(item, { ...draft, ...part }),
            pendingBreakdownCents:
              item.pendingBreakdownCents +
              (hasInterest(item) && part.bankMode === "pending"
                ? part.amountCents!
                : 0),
          }
        : item;
    }),
    records: [
      ...state.records.map((item) =>
        item.id === draft.editingId
          ? { ...item, status: "corrected" as const }
          : item,
      ),
      {
        id: draft.id,
        kind: "payment",
        date: draft.date,
        account: account?.name ?? "Sin afectar saldos",
        commitment: applications.map((item) => item.name).join(" + "),
        accountId: draft.source,
        ...(included ? { includedInAdjustmentId: draft.includedInAdjustmentId } : {}),
        applications,
        status: "active",
        correctsId: draft.editingId,
        correctionReason: draft.correctionReason,
        revision: state.revision + 1,
        originalDraft: draft,
        before: {
          accounts: base.accounts,
          commitments: base.commitments,
          reservations: base.reservations,
        },
        amountCents: cents,
        beforeCents: account?.balanceCents ?? 0,
        afterCents: account ? (included ? account.balanceCents : Math.max(0, account.balanceCents - cents)) : 0,
        shortageCents: shortage,
        detail: `${detail}${included ? " El pago ya estaba incluido en el saldo real de la cuenta: no se descontó otra vez. Se aplicó solo a lo pendiente del compromiso." : ""}${draft.note ? ` Nota: ${draft.note}` : ""}`,
      },
    ],
  };
}

function adjustBalanceImpl(
  state: DemoState,
  accountId: string,
  cents: number,
): DemoState {
  if (!withinLimit(cents)) throw new Error("Revisa el importe del saldo real.");
  const account = state.accounts.find((item) => item.id === accountId);
  if (!account) throw new Error("No encontramos la cuenta.");
  return {
    ...state,
    revision: state.revision + 1,
    accounts: state.accounts.map((item) =>
      item.id === accountId
        ? {
            ...item,
            balanceCents: cents,
            updated: localToday(),
            reconciled: true,
          }
        : item,
    ),
    records: [
      ...state.records,
      {
        id: crypto.randomUUID(),
        kind: "adjustment",
        date: localToday(),
        balanceScope: "account",
        accountId: account.id,
        account: account.name,
        commitment: "Saldo real actualizado",
        amountCents: Math.abs(cents - account.balanceCents),
        beforeCents: account.balanceCents,
        afterCents: cents,
        shortageCents: 0,
        detail: "Ajuste de saldo. No cuenta como ingreso ni gasto.",
      },
    ],
  };
}

/** El almacenamiento del navegador se valida antes de usarlo; no se descarta silenciosamente. */
export function restoreDemo(text: string): DemoState {
  const value: unknown = JSON.parse(text);
  const object = (v: unknown): v is { [key: string]: unknown } =>
    typeof v === "object" && v !== null;
  const str = (v: unknown): v is string => typeof v === "string";
  const date = (v: unknown): v is string => str(v) && validDate(v);
  const breakdown = (v: unknown, total: unknown) =>
    v === undefined ||
    (object(v) &&
      withinLimit(v.capitalCents) &&
      withinLimit(v.interestCents) &&
      withinLimit(v.chargesCents) &&
      v.capitalCents + v.interestCents + v.chargesCents === total);
  if (
    !object(value) ||
    value.version !== 1 ||
    !withinLimit(value.revision) ||
    !Array.isArray(value.accounts) ||
    !Array.isArray(value.commitments) ||
    !Array.isArray(value.records)
  )
    throw new Error(
      "No pudimos recuperar los datos guardados de la aplicación.",
    );
  if (
    !value.accounts.every(
      (a) =>
        object(a) &&
        str(a.id) &&
        str(a.name) &&
        (a.kind === undefined ||
          (typeof a.kind === "string" &&
            Object.hasOwn(accountKinds, a.kind))) &&
        withinLimit(a.balanceCents) &&
        date(a.updated) &&
        typeof a.reconciled === "boolean",
    )
  )
    throw new Error("Revisa las cuentas guardadas en la aplicación.");
  if (
    !value.commitments.every(
      (c) =>
        object(c) &&
        str(c.id) &&
        str(c.name) &&
        ["chain", "bank", "debt", "saving"].includes(String(c.kind)) &&
        typeof c.pinned === "boolean" &&
        withinLimit(c.capitalCents) &&
        withinLimit(c.pendingBreakdownCents) &&
        validInterestState(c as Commitment) &&
        Array.isArray(c.installments) &&
        c.installments.every(
          (r) =>
            object(r) &&
            date(r.date) &&
            withinLimit(r.remainingCents) &&
            breakdown(r.plannedBreakdown, r.originalCents ?? r.remainingCents),
        ),
    )
  )
    throw new Error("Revisa los compromisos guardados en la aplicación.");
  if (
    !value.records.every(
      (r) =>
        object(r) &&
        str(r.id) &&
        [
          "payment",
          "payment_note",
          "adjustment",
          "income",
          "expense",
          "transfer",
          "disbursement",
        ].includes(String(r.kind)) &&
        date(r.date) &&
        [r.account, r.commitment, r.detail].every(str) &&
        [r.amountCents, r.beforeCents, r.afterCents, r.shortageCents].every(
          withinLimit,
        ) &&
        (r.applications === undefined || (Array.isArray(r.applications) && r.applications.every(a =>
          object(a) && str(a.commitmentId) && str(a.name) && withinLimit(a.amountCents) && str(a.detail) &&
          (a.breakdown === undefined || (object(a.breakdown) && typeof a.breakdown.estimated === "boolean" &&
            [a.breakdown.capitalCents, a.breakdown.interestCents, a.breakdown.chargesCents].every(n => n === null || withinLimit(n)) &&
            (a.breakdown.estimated || (a.breakdown.capitalCents !== null && a.breakdown.interestCents !== null && a.breakdown.chargesCents !== null)) &&
            (Number(a.breakdown.capitalCents) + Number(a.breakdown.interestCents) + Number(a.breakdown.chargesCents) === a.amountCents)))))) ,
    )
  )
    throw new Error("Revisa el historial de la aplicación.");
  const d = value.draft;
  if (
    d !== null &&
    (!object(d) ||
      ![d.id, d.commitmentId, d.source, d.note, d.savedAt, d.date].every(str) ||
      typeof d.savedAt !== "string" ||
      Number.isNaN(Date.parse(d.savedAt)) ||
      !withinLimit(d.revision) ||
      ![d.amountCents, d.capitalCents, d.interestCents, d.chargesCents].every(
        (n) => n === null || validAmount(n),
      ) ||
      !["pending", "known", "capital", "auto"].includes(String(d.bankMode)) ||
      (d.includedInAdjustmentId !== undefined && (typeof d.includedInAdjustmentId !== "string" || !d.includedInAdjustmentId)) ||
      typeof d.capitalConfirmed !== "boolean")
  )
    throw new Error("No pudimos recuperar el borrador local.");
  const defaults = emptyFinance();
  for (const record of value.records) {
    if (record.adjustmentType !== undefined && (record.kind !== "adjustment" || !["rate", "capital"].includes(record.adjustmentType)))
      throw new Error("Revisa el tipo de ajuste financiero.");
    for (const app of record.applications ?? []) {
      if (app.coverage !== undefined && (!Array.isArray(app.coverage) || app.coverage.some((row: unknown) => !object(row) || !date(row.date) || !withinLimit(row.amountCents)) || new Set(app.coverage.map((row: { date: string }) => row.date)).size !== app.coverage.length))
        throw new Error("Revisa las cuotas cubiertas por el pago.");
      if (app.capitalPreservedById !== undefined && !value.records.slice(0, value.records.indexOf(record)).some(r => r.id === app.capitalPreservedById && r.kind === "adjustment" && r.applications?.some((a: { commitmentId: string }) => a.commitmentId === app.commitmentId)))
        throw new Error("Revisa la verificación de capital conservada.");
    }
    if (record.correction !== undefined) {
      const correction = record.correction;
      const preceding = value.records.slice(0, value.records.indexOf(record));
      const root = preceding.find(r => r.id === correction?.rootPaymentId);
      const parent = preceding.find(r => r.id === record.correctsId);
      if (!object(correction) || record.kind !== "payment" || !date(correction.settledOn) || !root?.before || !root.originalDraft || root.kind !== "payment" || !parent || parent.kind !== "payment" || parent.status !== "corrected" || (parent.correction?.rootPaymentId ?? parent.id) !== root.id || record.date !== root.date ||
        (correction.cashEffectId !== undefined && !preceding.some(r => r.id === correction.cashEffectId && (r.kind === "payment" || r.kind === "expense"))) ||
        (correction.cashPreservedById !== undefined && !preceding.some(r => r.id === correction.cashPreservedById && r.kind === "adjustment" && r.balanceScope === "account" && r.accountId === record.accountId)))
        throw new Error("Revisa el vínculo histórico de la corrección.");
    }
    if (record.linkedPaymentId !== undefined) {
      const original = value.records.slice(0, value.records.indexOf(record)).find(r => r.id === record.linkedPaymentId);
      if (record.kind !== "expense" || !original || original.kind !== "payment" || original.accountId !== "none" || original.amountCents !== record.amountCents ||
        value.records.filter(r => r.linkedPaymentId === record.linkedPaymentId).length !== 1)
        throw new Error("Revisa la salida asociada al pago anterior.");
    }
    if (record.kind === "payment_note" && (record.accountId !== "none" || record.beforeCents !== 0 || record.afterCents !== 0 || record.shortageCents !== 0 ||
      record.applications?.length !== 1 || record.applications[0].amountCents !== record.amountCents))
      throw new Error("Revisa el antecedente informativo: no debe modificar saldos.");
    if (record.kind === "transfer" && record.includedInAdjustmentId && !record.targetAccountId)
      throw new Error("Revisa las cuentas del movimiento incluido.");
    if (record.balanceScope !== undefined && (record.balanceScope !== "account" || record.kind !== "adjustment" || !str(record.accountId) || !value.accounts.some(a => object(a) && a.id === record.accountId)))
      throw new Error("Revisa la cuenta del ajuste de saldo.");
    if (record.includedInAdjustmentId !== undefined) {
      const index = value.records.indexOf(record);
      const adjustment = value.records.slice(0, index).find(a => a.id === record.includedInAdjustmentId);
      if (!str(record.includedInAdjustmentId) || !["income", "expense", "payment", "transfer"].includes(record.kind) || !adjustment ||
        adjustment.kind !== "adjustment" || adjustment.balanceScope !== "account" || adjustment.accountId !== record.accountId ||
        record.date > adjustment.date || record.beforeCents !== record.afterCents || record.shortageCents !== 0)
        throw new Error("Revisa el movimiento incluido en un saldo real anterior.");
      if (record.kind === "payment" && (!object(record.originalDraft) || record.originalDraft.includedInAdjustmentId !== record.includedInAdjustmentId || record.originalDraft.source !== record.accountId))
        throw new Error("Revisa la evidencia del pago incluido en un saldo real.");
    }
    if (record.targetAccountId !== undefined || record.targetIncludedInAdjustmentId !== undefined) {
      if (record.kind !== "transfer" || !str(record.targetAccountId) || record.targetAccountId === record.accountId ||
        !value.accounts.some(a => a.id === record.targetAccountId) || !withinLimit(record.targetBeforeCents) || !withinLimit(record.targetAfterCents))
        throw new Error("Revisa las cuentas de la transferencia incluida.");
      const targetEffect = record.targetIncludedInAdjustmentId ? 0 : record.amountCents;
      if (record.targetAfterCents !== record.targetBeforeCents! + targetEffect)
        throw new Error("Revisa el efecto de la transferencia en destino.");
      if (record.targetIncludedInAdjustmentId) {
        const adjustment = value.records.slice(0, value.records.indexOf(record)).find(a => a.id === record.targetIncludedInAdjustmentId);
        if (!adjustment || adjustment.kind !== "adjustment" || adjustment.balanceScope !== "account" ||
          adjustment.accountId !== record.targetAccountId || record.date > adjustment.date)
          throw new Error("Revisa el saldo de destino que ya incluía la transferencia.");
      }
    }
  }
  const result = { ...defaults, ...value } as DemoState;
  if (!Array.isArray(result.commitmentTypes) || !result.commitmentTypes.every(t =>
    object(t) && str(t.id) && !!t.id && str(t.name) && !!t.name.trim() && t.name.length <= 50) ||
    new Set(result.commitmentTypes.map(t => t.id)).size !== result.commitmentTypes.length ||
    new Set(result.commitmentTypes.map(t => t.name.trim().toLocaleLowerCase("es-CO"))).size !== result.commitmentTypes.length)
    throw new Error("Revisa los tipos de compromiso guardados.");
  if (result.commitments.some(c => (c.typeName !== undefined && (typeof c.typeName !== "string" || c.typeName.length > 50)) ||
    (c.typeId !== undefined && (typeof c.typeId !== "string" || (!!c.typeId && !result.commitmentTypes.some(t => t.id === c.typeId))))))
    throw new Error("Revisa el tipo asociado al compromiso.");
  if (
    !Array.isArray(result.reservations) ||
    !result.reservations.every(
      (r) =>
        object(r) &&
        [r.id, r.accountId, r.commitmentId].every(str) &&
        withinLimit(r.amountCents) &&
        date(r.date),
    )
  )
    throw new Error("No pudimos recuperar las reservas.");
  if (
    !Array.isArray(result.counterparts) ||
    !result.counterparts.every(
      (c) =>
        object(c) && [c.id, c.name, c.bank, c.reference, c.notes].every(str),
    )
  )
    throw new Error("No pudimos recuperar las contrapartes.");
  if (
    !Array.isArray(result.categories) ||
    !result.categories.every(str) ||
    !object(result.forms)
  )
    throw new Error("Revisa las categorías y borradores guardados.");
  if (
    !object(result.settings) ||
    typeof result.settings.dueEnabled !== "boolean" ||
    typeof result.settings.inactivityEnabled !== "boolean" ||
    ![
      result.settings.dueDays,
      result.settings.inactivityDays,
      result.settings.repeatDays,
    ].every(withinLimit)
  )
    throw new Error("Revisa los ajustes de avisos.");
  for (const item of result.commitments) {
    if (
      ![
        item.accumulatedCents ?? 0,
        item.goalCents ?? 0,
        item.disbursedCents ?? 0,
      ].every(withinLimit)
    )
      throw new Error("Revisa los importes del compromiso.");
    const s = item.schedule;
    if (
      s &&
      ((s.unknownCount !== undefined && (typeof s.unknownCount !== "boolean" || (s.unknownCount && (s.mode !== "recurring" || s.end !== null)))) ||
        !["once", "explicit", "recurring"].includes(s.mode) ||
        !date(s.start) ||
        (s.end !== null && !date(s.end)) ||
        !withinLimit(s.amountCents) ||
        !breakdown(s.plannedBreakdown, s.amountCents) ||
        !Array.isArray(s.days) ||
        !s.days.every(
          (day) => Number.isInteger(day) && day >= 1 && day <= 31,
        ) ||
        !Array.isArray(s.exceptions) ||
        !s.exceptions.every(
          (e) =>
            date(e.date) &&
            typeof e.skip === "boolean" &&
            (e.movedTo === null || date(e.movedTo)) &&
            (e.amountCents === null || withinLimit(e.amountCents)),
        ))
    )
      throw new Error("Revisa la programación guardada.");
    const plan = s?.plan;
    if (
      plan &&
      (!Number.isInteger(plan.count) ||
        plan.count < 1 ||
        plan.count > 600 ||
        !["weekly", "biweekly", "semimonthly", "monthly"].includes(
          plan.frequency,
        ) ||
        !date(plan.start) ||
        typeof plan.sameAmount !== "boolean" ||
        typeof plan.customCount !== "boolean" ||
        !withinLimit(plan.amountCents) ||
        typeof plan.appliedKey !== "string" ||
        !Number.isFinite(plan.firstDay) ||
        !Number.isFinite(plan.secondDay) ||
        (plan.frequency === "semimonthly" &&
          (!Number.isInteger(plan.firstDay) ||
            !Number.isInteger(plan.secondDay) ||
            plan.firstDay < 1 ||
            plan.firstDay > 15 ||
            plan.secondDay < 16 ||
            plan.secondDay > 31)))
    )
      throw new Error("Revisa la configuración de cuotas guardada.");
  }
  if (
    result.draft?.allocations &&
    (!Array.isArray(result.draft.allocations) ||
      !result.draft.allocations.every(
        (p) =>
          str(p.commitmentId) &&
          (p.amountCents === null || validAmount(p.amountCents)) &&
          ["pending", "known", "capital", "auto"].includes(p.bankMode) &&
          [p.capitalCents, p.interestCents, p.chargesCents].every(
            (n) => n === null || validAmount(n),
          ) &&
          typeof p.capitalConfirmed === "boolean",
      ))
  )
    throw new Error("Revisa el reparto guardado.");
  return result;
}

export const confirmPayment = trackedCommand("confirmPayment", confirmPaymentImpl);

export const adjustBalance = trackedCommand("adjustBalance", adjustBalanceImpl);

export const beginCorrection = trackedCommand("beginCorrection", beginCorrectionImpl);
