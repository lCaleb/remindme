import { trackedCommand, stableJson } from "./finance-command";
import {
  available,
  beginCorrection,
  hasInterest,
  localToday,
  newDraft,
  remaining,
  validDate,
  withinLimit,
  type Commitment,
  type Account,
  type Counterpart,
  type DemoState,
  type Draft,
  type Record as FinanceRecord,
} from "./demo-finance";
import { expandSchedule, horizon } from "./demo-schedule";
import { formatMoney } from "./money";
import { accountDetails } from "./account-policy";
import { accountAdjustmentForInclusion, includedBalanceAdjustment } from "./balance-reconciliation";
import { calculateInterest, rateLabel, validInterestState, validInterestRate, type InterestRate } from "./commitment-interest";
import {
  installmentPlanError,
  installmentPlanKey,
  plannedBreakdownError,
} from "./demo-installments";

const requireAmount = (amount: number, positive = true) => {
  if (!withinLimit(amount) || (positive && amount === 0))
    throw new Error(
      "Revisa el importe. Debe ser positivo y no superar $10.000.000.000.",
    );
};
const requireDate = (date: string) => {
  if (!validDate(date) || date > localToday())
    throw new Error("Selecciona la fecha de un movimiento ya realizado.");
};
export type MoneyOperation = {
  paymentId?: string;
  includedInAdjustmentId?: string;
  targetIncludedInAdjustmentId?: string;
  id: string;
  kind: "income" | "expense" | "transfer" | "disbursement";
  accountId: string;
  targetId: string;
  commitmentId: string;
  amountCents: number;
  category: string;
  date: string;
  note: string;
  allowZero: boolean;
};

function recordMovementImpl(
  state: DemoState,
  operation: MoneyOperation,
): DemoState {
  if (state.records.some((item) => item.id === operation.id)) return state;
  requireAmount(operation.amountCents);
  requireDate(operation.date);
  const linkedPayment = operation.paymentId ? state.records.find(r => r.id === operation.paymentId) : undefined;
  if (operation.paymentId && (operation.kind !== "expense" || linkedPayment?.kind !== "payment" || linkedPayment.status === "corrected" ||
    linkedPayment.accountId !== "none" || operation.amountCents !== linkedPayment.amountCents || state.records.some(r => r.linkedPaymentId === operation.paymentId)))
    throw new Error("Elige un pago vigente sin cuenta ni salida asociada y conserva su importe completo.");
  const account = state.accounts.find(
    (item) => item.id === operation.accountId,
  );
  if (!account) throw new Error("Selecciona una cuenta disponible.");
  const included = includedBalanceAdjustment(state, operation);
  const target = state.accounts.find((item) => item.id === operation.targetId);
  const commitment = state.commitments.find(
    (item) => item.id === operation.commitmentId,
  );
  if (operation.kind === "transfer" && (!target || target.id === account.id))
    throw new Error("La transferencia debe ir a otra cuenta propia.");
  if (operation.targetIncludedInAdjustmentId && operation.kind !== "transfer")
    throw new Error("Solo una transferencia puede incluir un saldo de destino.");
  const targetIncluded = operation.targetIncludedInAdjustmentId
    ? accountAdjustmentForInclusion(state, operation.targetId, operation.date, operation.targetIncludedInAdjustmentId)
    : undefined;
  if (
    ["income", "expense"].includes(operation.kind) &&
    !state.categories.includes(operation.category)
  )
    throw new Error("Selecciona una categoría disponible.");
  if (operation.kind === "disbursement" && commitment?.kind !== "chain")
    throw new Error("Elige un compromiso que permita registrar dinero recibido.");
  if (operation.kind === "disbursement")
    requireAmount(
      (commitment?.disbursedCents ?? 0) + operation.amountCents,
      false,
    );
  const credit =
    operation.kind === "income" || operation.kind === "disbursement";
  const shortage = credit || included
    ? 0
    : Math.max(0, operation.amountCents - account.balanceCents);
  if (shortage && (operation.kind === "transfer" || !operation.allowZero))
    throw new Error(
      operation.kind === "transfer"
        ? "Actualiza el saldo real antes de transferir; no se puede crear dinero entre cuentas."
        : "Actualiza el saldo o confirma que quieres dejarlo en $0.",
    );
  const after = included ? account.balanceCents : credit
    ? account.balanceCents + operation.amountCents
    : Math.max(0, account.balanceCents - operation.amountCents);
  requireAmount(after, false);
  if (target && operation.kind === "transfer" && !targetIncluded)
    requireAmount(target.balanceCents + operation.amountCents, false);
  const record: FinanceRecord = {
    id: operation.id,
    kind: operation.kind,
    ...(linkedPayment ? { linkedPaymentId: linkedPayment.id } : {}),
    accountId: account.id,
    ...(included ? { includedInAdjustmentId: included.id } : {}),
    ...(target && operation.kind === "transfer" ? {
      targetAccountId: target.id,
      targetBeforeCents: target.balanceCents,
      targetAfterCents: target.balanceCents + (targetIncluded ? 0 : operation.amountCents),
      ...(targetIncluded ? { targetIncludedInAdjustmentId: targetIncluded.id } : {}),
    } : {}),
    account: account.name,
    commitment:
      operation.kind === "income"
        ? "Ingreso recibido"
        : operation.kind === "expense"
          ? linkedPayment ? `Salida del pago de ${linkedPayment.commitment}` : "Salida registrada"
          : operation.kind === "disbursement"
            ? `Desembolso de ${commitment!.name}`
            : `Transferencia a ${target!.name}`,
    category: operation.category,
    date: operation.date,
    amountCents: operation.amountCents,
    beforeCents: account.balanceCents,
    afterCents: after,
    shortageCents: shortage,
    detail: `${operation.kind === "transfer" ? "Entre cuentas propias; no es ingreso ni gasto." : operation.kind === "disbursement" ? "Dinero recibido del compromiso; no cubre aportes pendientes." : operation.category}.${included ? operation.kind === "transfer" ? " El saldo de origen ya lo incluía: se conserva." : " Ya estaba incluido en el saldo real: se guarda en el historial sin cambiar el saldo otra vez." : ""}${targetIncluded ? " El saldo de destino ya lo incluía: se conserva." : ""}${operation.note ? ` ${operation.note}` : ""}`,
  };
  return {
    ...state,
    revision: state.revision + 1,
    forms: { ...state.forms, [operation.paymentId ? `payment-expense-${operation.paymentId}` : "movement"]: undefined },
    accounts: state.accounts.map((item) =>
      item.id === account.id && !included
        ? {
            ...item,
            balanceCents: after,
            reconciled: shortage === 0 && item.reconciled,
          }
        : item.id === target?.id && operation.kind === "transfer" && !targetIncluded
          ? { ...item, balanceCents: item.balanceCents + operation.amountCents }
          : item,
    ),
    commitments: state.commitments.map((item) =>
      item.id === commitment?.id && operation.kind === "disbursement"
        ? {
            ...item,
            disbursedCents: (item.disbursedCents ?? 0) + operation.amountCents,
          }
        : item,
    ),
    records: [...state.records, record],
  };
}

export function discardPaymentDraft(
  state: DemoState,
  expectedId: string,
): DemoState {
  if (state.draft?.id !== expectedId)
    throw new Error(
      "El borrador cambió; revisa el pago pendiente antes de descartarlo.",
    );
  return { ...state, draft: null };
}

/** Persistir requiere conservar el borrador esperado; abrir el formulario no llama esta operación. */
export function persistPaymentDraft(
  state: DemoState,
  draft: Draft,
  expected: Draft | null,
): DemoState {
  if (stableJson(state.draft) !== stableJson(expected))
    throw new Error(
      "El borrador cambió en otra pestaña; revísalo antes de guardar estos datos.",
    );
  return { ...state, draft };
}

function saveAccountImpl(
  state: DemoState,
  input: Pick<Account, "id" | "name" | "kind">,
  draftKey = "account",
): DemoState {
  const { name, kind } = accountDetails(input, state.accounts);
  const previous = state.accounts.find((account) => account.id === input.id);
  const account: Account = previous
    ? { ...previous, name, kind }
    : {
        ...input,
        name,
        kind,
        balanceCents: 0,
        updated: localToday(),
        reconciled: false,
      };
  return {
    ...state,
    revision: state.revision + 1,
    accounts: previous
      ? state.accounts.map((item) => (item.id === input.id ? account : item))
      : [...state.accounts, account],
    forms: { ...state.forms, [draftKey]: undefined },
  };
}

/** La asociación pertenece al compromiso; no cambia cuotas, cuentas ni pagos. */
function associateCounterpartImpl(
  state: DemoState,
  commitmentId: string,
  counterpartId: string,
  expectedId: string,
): DemoState {
  const commitment = state.commitments.find((item) => item.id === commitmentId);
  if (!commitment) throw new Error("El compromiso ya no está disponible.");
  if ((commitment.counterpartId ?? "") !== expectedId)
    throw new Error(
      "La contraparte cambió en otra pestaña. Vuelve al pago y revisa la asociación.",
    );
  if (
    counterpartId &&
    !state.counterparts.some((item) => item.id === counterpartId)
  )
    throw new Error("Selecciona una contraparte disponible.");
  if (counterpartId === expectedId) return state;
  if (state.draft?.editingId)
    throw new Error(
      "Termina o descarta la corrección del pago antes de cambiar la contraparte.",
    );
  return {
    ...state,
    revision: state.revision + 1,
    commitments: state.commitments.map((item) =>
      item.id === commitmentId ? { ...item, counterpartId } : item,
    ),
  };
}

function saveCommitmentImpl(state: DemoState, item: Commitment): DemoState {
  const selectedType = item.typeId ? state.commitmentTypes.find(t => t.id === item.typeId) : undefined;
  if (item.typeId && !selectedType) throw new Error("Elige un tipo disponible o deja el compromiso sin tipo.");
  if (item.typeName !== undefined && (typeof item.typeName !== "string" || item.typeName.trim().length > 50))
    throw new Error("El nombre del tipo debe tener hasta 50 caracteres.");
  item = { ...item, typeName: selectedType?.name ?? item.typeName?.trim() };
  if (!validInterestState(item)) throw new Error("Revisa la tasa y la fecha desde la que aplica.");
  if (item.schedule?.unknownCount && (item.schedule.mode !== "recurring" || item.schedule.end !== null))
    throw new Error("Una cantidad desconocida de cuotas necesita recurrencia sin fecha final.");
  if (!item.name.trim()) throw new Error("Escribe el nombre del compromiso.");
  if (hasInterest(item) && !["bank", "debt"].includes(item.kind))
    throw new Error(
      "Los intereses corresponden a una deuda. Elige deuda o banco.",
    );
  [
    item.capitalCents,
    item.pendingBreakdownCents,
    item.accumulatedCents ?? 0,
    item.goalCents ?? 0,
  ].forEach((amount) => requireAmount(amount, false));
  if (
    item.counterpartId &&
    !state.counterparts.some((c) => c.id === item.counterpartId)
  )
    throw new Error("Selecciona una contraparte disponible.");
  const schedule = item.schedule;
  if (hasInterest(item)) {
    const planned =
      schedule?.mode === "recurring"
        ? [
            {
              plannedBreakdown: schedule.plannedBreakdown,
              remainingCents: schedule.amountCents,
            },
          ]
        : item.installments;
    for (const row of planned) {
      const error = plannedBreakdownError(
        row.plannedBreakdown,
        "originalCents" in row
          ? (row.originalCents ?? row.remainingCents)
          : row.remainingCents,
      );
      if (error) throw new Error(error);
    }
  }
  if (schedule) {
    if (
      !validDate(schedule.start) ||
      (schedule.end &&
        (!validDate(schedule.end) || schedule.end < schedule.start))
    )
      throw new Error("Revisa el inicio y el fin de la programación.");
    if (
      schedule.mode === "recurring" &&
      (!schedule.days.length ||
        schedule.days.some(
          (day) => !Number.isInteger(day) || day < 1 || day > 31,
        ))
    )
      throw new Error("Elige al menos un día del mes, entre 1 y 31.");
    if (schedule.mode === "recurring") requireAmount(schedule.amountCents);
    if (
      schedule.exceptions.some(
        (e) =>
          !validDate(e.date) ||
          (e.movedTo && !validDate(e.movedTo)) ||
          (e.amountCents !== null && !withinLimit(e.amountCents)),
      )
    )
      throw new Error("Revisa las excepciones de fecha e importe.");
    if (
      new Set(schedule.exceptions.map((e) => e.date)).size !==
      schedule.exceptions.length
    )
      throw new Error("Una fecha solo puede tener una excepción.");
    if (
      schedule.mode === "recurring" &&
      schedule.exceptions.some((e) => {
        const value = new Date(`${e.date}T12:00:00Z`);
        const last = new Date(
          Date.UTC(value.getUTCFullYear(), value.getUTCMonth() + 1, 0),
        ).getUTCDate();
        return (
          e.date < schedule.start ||
          (!!schedule.end && e.date > schedule.end) ||
          !schedule.days.some(
            (day) => Math.min(day, last) === value.getUTCDate(),
          ) ||
          (!e.skip && e.amountCents !== null && e.amountCents === 0)
        );
      })
    )
      throw new Error(
        "Cada excepción debe corresponder a una fecha programada. Para omitir el importe, usa ‘Omitir este aporte’. ",
      );
  }
  if (!item.installments.length && schedule?.mode !== "recurring")
    throw new Error("Añade al menos una cuota o pago único.");
  if (
    item.installments.some(
      (row) => !validDate(row.date) || !withinLimit(row.remainingCents),
    )
  )
    throw new Error("Revisa las fechas e importes de las cuotas.");
  if (
    new Set(item.installments.map((row) => row.date)).size !==
    item.installments.length
  )
    throw new Error(
      "Combina las cuotas de una misma fecha en un solo importe.",
    );
  const previous = state.commitments.find((c) => c.id === item.id);
  const applied = state.records.some(
    (r) =>
      r.status !== "corrected" &&
      r.kind === "payment" &&
      (r.applications?.some((a) => a.commitmentId === item.id) ||
        (!r.applications && r.commitment === previous?.name)),
  );
  const financialHistory = applied || state.records.some(r => r.kind === "adjustment" && r.applications?.some(a => a.commitmentId === item.id));
  if (schedule?.mode === "explicit" && schedule.plan) {
    const plan = schedule.plan;
    const error = installmentPlanError(plan);
    if (error) throw new Error(error);
    if (
      plan.appliedKey !== installmentPlanKey(plan) ||
      item.installments.length !== plan.count
    )
      throw new Error(
        "Prepara las cuotas desde el paso 1 antes de revisar el compromiso.",
      );
    if (
      !applied &&
      plan.sameAmount &&
      item.installments.some((row) => row.remainingCents !== plan.amountCents)
    )
      throw new Error(
        "Hay importes distintos. Elige valores diferentes o genera las cuotas con un mismo valor.",
      );
  }
  if (
    previous &&
    financialHistory &&
    (stableJson(previous.installments) !==
      stableJson(item.installments) ||
      stableJson(previous.schedule) !== stableJson(item.schedule) ||
      previous.kind !== item.kind ||
      hasInterest(previous) !== hasInterest(item) ||
      previous.capitalCents !== item.capitalCents ||
      stableJson(previous.interestRates) !== stableJson(item.interestRates) ||
      previous.interestThrough !== item.interestThrough ||
      previous.unpaidInterestCents !== item.unpaidInterestCents ||
      previous.capitalEstimated !== item.capitalEstimated ||
      (previous.accumulatedCents ?? 0) !== (item.accumulatedCents ?? 0))
  )
    throw new Error(
      "Este compromiso ya tiene pagos: conserva sus cuotas y modalidad; puedes editar nombre, contraparte, meta, fijación y avisos.",
    );
  if (
    item.reminderDays !== undefined &&
    (!Number.isInteger(item.reminderDays) ||
      item.reminderDays < 0 ||
      item.reminderDays > 365)
  )
    throw new Error("La anticipación debe estar entre 0 y 365 días.");
  if (
    !applied &&
    schedule?.mode !== "recurring" &&
    item.installments.some((row) => row.remainingCents === 0)
  )
    throw new Error("Las cuotas nuevas deben tener un importe mayor que $0.");
  let final = expandSchedule(
    {
      ...item,
      name: item.name.trim(),
      installments:
        schedule?.mode === "recurring" && !applied
          ? []
          : [...item.installments].sort((a, b) => a.date.localeCompare(b.date)),
    },
    horizon(localToday()),
  );
  if (!hasInterest(final) && final.kind === "debt")
    final = { ...final, capitalCents: remaining(final) };
  requireAmount(final.capitalCents, false);
  return {
    ...state,
    revision: state.revision + 1,
    commitments: previous
      ? state.commitments.map((c) => (c.id === item.id ? final : c))
      : [...state.commitments, final],
    forms: {
      ...state.forms,
      [`commitment-${item.id}`]: undefined,
      ...(!previous ? { "commitment-new": undefined } : {}),
    },
  };
}

/** El tipo es una etiqueta reutilizable; nunca define capital, intereses ni programación. */
function saveCommitmentTypeImpl(
  state: DemoState,
  input: { id: string; name: string },
  expectedRevision: number,
  draftKey: string,
): DemoState {
  if (state.revision !== expectedRevision) throw new Error("Los datos cambiaron. Vuelve a abrir la edición del tipo.");
  const name = input.name.trim();
  if (!input.id || ["none", "legacy"].includes(input.id) || !name || name.length > 50 || state.commitmentTypes.some(t =>
    t.id !== input.id && t.name.toLocaleLowerCase("es-CO") === name.toLocaleLowerCase("es-CO")))
    throw new Error("Escribe un nombre de tipo de hasta 50 caracteres, sin repetir otro.");
  const previous = state.commitmentTypes.find(t => t.id === input.id);
  const type = { id: input.id, name };
  return { ...state, revision: state.revision + 1,
    commitmentTypes: previous ? state.commitmentTypes.map(t => t.id === input.id ? type : t) : [...state.commitmentTypes, type],
    commitments: state.commitments.map(c => c.typeId === input.id ? { ...c, typeName: name } : c),
    forms: { ...Object.fromEntries(Object.entries(state.forms).map(([key, value]) => [key,
      value && typeof value === "object" && "typeId" in value && value.typeId === input.id
        ? { ...value, typeName: name } : value])), [draftKey]: undefined },
  };
}

/** Ajuste explícito: no mueve cuentas, no convierte intereses en capital ni reescribe pagos. */
function adjustCommitmentFinanceImpl(
  state: DemoState,
  id: string,
  change: { kind: "rate"; rate: InterestRate } | { kind: "balance"; capitalCents: number; effectiveFrom: string },
  expectedRevision: number,
): DemoState {
  if (state.revision !== expectedRevision) throw new Error("Los datos cambiaron. Cierra el ajuste y vuelve a abrirlo.");
  if (state.draft?.editingId) throw new Error("Termina o descarta la corrección del pago antes de ajustar sus condiciones.");
  const item = state.commitments.find(c => c.id === id);
  if (!item || !hasInterest(item)) throw new Error("No encontramos una deuda con intereses.");
  const effectiveFrom = change.kind === "rate" ? change.rate.effectiveFrom : change.effectiveFrom;
  requireDate(effectiveFrom);
  const lastPayment = state.records.filter(r => r.kind === "payment" && r.status !== "corrected" &&
    (r.applications?.some(a => a.commitmentId === id) || r.originalDraft?.commitmentId === id)).map(r => r.date).sort().at(-1);
  if (effectiveFrom < (item.interestThrough ?? "") || effectiveFrom < (lastPayment ?? ""))
    throw new Error("El ajuste no puede ser anterior a un pago o ajuste ya registrado. Los pagos anteriores conservan sus condiciones.");
  let next: Commitment;
  let detail: string;
  if (change.kind === "rate") {
    if (!validInterestRate(change.rate)) throw new Error("Revisa la tasa: usa de 0 a 1000 % o deja el valor vacío si no lo conoces.");
    const rates = item.interestRates ?? [];
    if (effectiveFrom < (rates.at(-1)?.effectiveFrom ?? "")) throw new Error("La nueva tasa no puede ser anterior a la última condición guardada.");
    next = { ...item, interestRates: [...rates.filter(r => r.effectiveFrom !== effectiveFrom), change.rate] };
    detail = `Cambio de tasa: ${rateLabel(rates.at(-1))} → ${rateLabel(change.rate)}. Aplica desde ${effectiveFrom}; conserva los pagos anteriores.`;
  } else {
    requireAmount(change.capitalCents, false);
    const accrued = calculateInterest(item, { commitmentId: id, amountCents: 0, chargesCents: 0, bankMode: "auto", capitalCents: 0, interestCents: 0, capitalConfirmed: false }, effectiveFrom);
    if (accrued.error) throw new Error(accrued.error);
    next = { ...item, capitalCents: change.capitalCents, capitalEstimated: false,
      interestThrough: effectiveFrom, unpaidInterestCents: accrued.unpaidInterestCents };
    detail = `Capital verificado: ${formatMoney(item.capitalCents)} → ${formatMoney(change.capitalCents)}. No es un pago ni un ingreso. Los desgloses desconocidos anteriores siguen pendientes.`;
  }
  return { ...state, revision: state.revision + 1,
    commitments: state.commitments.map(c => c.id === id ? next : c),
    records: [...state.records, { id: crypto.randomUUID(), kind: "adjustment", adjustmentType: change.kind === "rate" ? "rate" : "capital", date: effectiveFrom,
      account: "Sin afectar saldos", commitment: item.name, applications: [{ commitmentId: id, name: item.name, amountCents: 0, detail }],
      amountCents: change.kind === "balance" ? Math.abs(change.capitalCents - item.capitalCents) : 0,
      beforeCents: item.capitalCents, afterCents: next.capitalCents, shortageCents: 0, detail }],
  };
}

function reserveMoneyImpl(
  state: DemoState,
  accountId: string,
  allocations: { commitmentId: string; amountCents: number }[],
  id: string,
): DemoState {
  if (state.reservations.some((item) => item.id.startsWith(`${id}:`)))
    return state;
  if (!state.accounts.some((item) => item.id === accountId))
    throw new Error("Selecciona una cuenta.");
  const parts = allocations.filter((item) => item.amountCents > 0);
  if (
    !parts.length ||
    new Set(parts.map((item) => item.commitmentId)).size !== parts.length
  )
    throw new Error("Revisa los destinos de la reserva.");
  parts.forEach((item) => {
    requireAmount(item.amountCents);
    if (!state.commitments.some((c) => c.id === item.commitmentId))
      throw new Error("Un compromiso ya no está disponible.");
  });
  if (
    parts.reduce((sum, item) => sum + item.amountCents, 0) >
    available(state, accountId)
  )
    throw new Error("Las reservas superan el dinero libre de esta cuenta.");
  return {
    ...state,
    revision: state.revision + 1,
    forms: { ...state.forms, reserve: undefined },
    reservations: [
      ...state.reservations,
      ...parts.map((part, index) => ({
        ...part,
        id: `${id}:${index}`,
        accountId,
        date: localToday(),
      })),
    ],
  };
}

function releaseReservationImpl(state: DemoState, id: string): DemoState {
  return {
    ...state,
    revision: state.revision + 1,
    reservations: state.reservations.filter((item) => item.id !== id),
  };
}

function startReservedPaymentImpl(
  state: DemoState,
  accountId: string,
): DemoState {
  if (state.draft)
    throw new Error(
      "Retoma o descarta el borrador de pago antes de usar estas reservas.",
    );
  const sums = new Map<string, number>();
  state.reservations
    .filter((r) => r.accountId === accountId)
    .forEach((r) =>
      sums.set(r.commitmentId, (sums.get(r.commitmentId) ?? 0) + r.amountCents),
    );
  if (!sums.size) throw new Error("Esta cuenta no tiene reservas.");
  const drafts = Array.from(sums, ([id, cents]) => ({
    ...newDraft(state, id),
    amountCents: cents,
  }));
  const [first, ...extra] = drafts;
  return {
    ...state,
    draft: { ...first, source: accountId, allocations: extra },
  };
}

function saveCounterpartImpl(
  state: DemoState,
  counterpart: Counterpart,
  draftKey = "counterpart",
): DemoState {
  if (!counterpart.name.trim() || !counterpart.reference.trim())
    throw new Error("Completa el nombre y los datos de pago.");
  return {
    ...state,
    revision: state.revision + 1,
    counterparts: state.counterparts.some((c) => c.id === counterpart.id)
      ? state.counterparts.map((c) =>
          c.id === counterpart.id ? counterpart : c,
        )
      : [...state.counterparts, counterpart],
    forms: { ...state.forms, [draftKey]: undefined },
  };
}

export { beginCorrection };

export const recordMovement = trackedCommand("recordMovement", recordMovementImpl);

export const saveAccount = trackedCommand("saveAccount", saveAccountImpl);

export const associateCounterpart = trackedCommand("associateCounterpart", associateCounterpartImpl);

export const saveCommitment = trackedCommand("saveCommitment", saveCommitmentImpl);

export const saveCommitmentType = trackedCommand("saveCommitmentType", saveCommitmentTypeImpl);

export const adjustCommitmentFinance = trackedCommand("adjustCommitmentFinance", adjustCommitmentFinanceImpl);

export const reserveMoney = trackedCommand("reserveMoney", reserveMoneyImpl);

export const releaseReservation = trackedCommand("releaseReservation", releaseReservationImpl);

export const startReservedPayment = trackedCommand("startReservedPayment", startReservedPaymentImpl);

export const saveCounterpart = trackedCommand("saveCounterpart", saveCounterpartImpl);

export const saveCategory = trackedCommand("saveCategory", (state: DemoState, value: string): DemoState => {
 const name = value.trim();
 if (!name || name.length > 60 || state.categories.some(c => c.toLocaleLowerCase("es-CO") === name.toLocaleLowerCase("es-CO"))) throw new Error("Escribe una categoría nueva, sin repetir una existente.");
 return {...state, revision: state.revision+1, categories:[...state.categories,name]};
});
export const saveSettings = trackedCommand("saveSettings", (state: DemoState, settings: DemoState["settings"]): DemoState => {
 if (typeof settings.dueEnabled !== "boolean" || typeof settings.inactivityEnabled !== "boolean" || !Number.isInteger(settings.dueDays) || settings.dueDays<0 || settings.dueDays>365 || !Number.isInteger(settings.inactivityDays) || settings.inactivityDays<1 || settings.inactivityDays>3650 || !Number.isInteger(settings.repeatDays) || settings.repeatDays<1 || settings.repeatDays>365) throw new Error("Revisa los plazos de los avisos.");
 return {...state, revision:state.revision+1, settings, forms:{...state.forms, settings:undefined}};
});
