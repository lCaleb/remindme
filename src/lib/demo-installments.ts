import {
  validDate,
  withinLimit,
  type Installment,
  type PlannedBreakdown,
} from "./demo-finance";

export function plannedBreakdownError(
  value: PlannedBreakdown | undefined,
  total: number,
): string | null {
  if (!value) return null;
  if (
    ![value.capitalCents, value.interestCents, value.chargesCents].every(
      withinLimit,
    )
  )
    return "Completa capital, intereses y cargos previstos; puedes indicar $0.";
  if (
    value.capitalCents! + value.interestCents! + value.chargesCents! !==
    total
  )
    return "El capital, los intereses y los cargos previstos deben sumar el importe total de cada cuota.";
  return null;
}

export type InstallmentPlan = {
  count: number;
  customCount: boolean;
  frequency: "weekly" | "biweekly" | "semimonthly" | "monthly";
  start: string;
  firstDay: number;
  secondDay: number;
  sameAmount: boolean;
  amountCents: number | null;
  appliedKey?: string;
};

export const frequencyLabel = {
  weekly: "Semanal",
  biweekly: "Cada 14 días",
  semimonthly: "Quincenal · dos veces al mes",
  monthly: "Mensual",
};
export function defaultInstallmentPlan(rows: Installment[]): InstallmentPlan {
  const start = rows[0]?.date ?? "";
  const day = Number(start.slice(-2)) || 1;
  return {
    count: rows.length > 1 ? rows.length : 12,
    customCount: false,
    frequency: "monthly",
    start,
    firstDay: day > 15 ? Math.min(15, day - 15) : day,
    secondDay: day > 15 ? day : day + 15,
    sameAmount: new Set(rows.map((row) => row.remainingCents)).size <= 1,
    amountCents: rows[0]?.remainingCents || null,
  };
}

/** La selección de valor uniforme/diferente no regenera ni borra ajustes por sí sola. */
export const installmentPlanKey = (plan: InstallmentPlan) =>
  JSON.stringify([
    plan.count,
    plan.frequency,
    plan.start,
    plan.firstDay,
    plan.secondDay,
    plan.amountCents,
  ]);

export function installmentPlanError(plan: InstallmentPlan): string | null {
  if (!Number.isInteger(plan.count) || plan.count < 1 || plan.count > 600)
    return "Elige entre 1 y 600 cuotas.";
  if (!validDate(plan.start)) return "Elige una fecha inicial válida.";
  if (!Object.keys(frequencyLabel).includes(plan.frequency))
    return "Elige una frecuencia disponible.";
  if (!withinLimit(plan.amountCents) || plan.amountCents === 0)
    return "Indica un importe base mayor que $0.";
  if (
    plan.frequency === "semimonthly" &&
    (!Number.isInteger(plan.firstDay) ||
      plan.firstDay < 1 ||
      plan.firstDay > 15 ||
      !Number.isInteger(plan.secondDay) ||
      plan.secondDay < 16 ||
      plan.secondDay > 31)
  )
    return "Elige un día del 1 al 15 y otro del 16 al 31.";
  return null;
}

/** Genera cuotas finitas en fechas civiles UTC; los importes ya están en centavos. */
export function generateInstallments(plan: InstallmentPlan): Installment[] {
  const error = installmentPlanError(plan);
  if (error) throw new Error(error);
  const start = new Date(`${plan.start}T12:00:00Z`);
  const rows: Installment[] = [];
  const add = (date: string) => {
    if (!validDate(date))
      throw new Error("Las fechas exceden el rango permitido.");
    rows.push({
      date,
      remainingCents: plan.amountCents!,
      originalCents: plan.amountCents!,
    });
  };
  if (plan.frequency === "weekly" || plan.frequency === "biweekly") {
    for (let index = 0; index < plan.count; index++) {
      const date = new Date(start);
      date.setUTCDate(
        start.getUTCDate() + index * (plan.frequency === "weekly" ? 7 : 14),
      );
      add(date.toISOString().slice(0, 10));
    }
  } else {
    const anchor = start.getUTCDate();
    for (let month = 0; rows.length < plan.count; month++) {
      const date = new Date(start);
      date.setUTCDate(1);
      date.setUTCMonth(start.getUTCMonth() + month);
      if (date.getUTCFullYear() > 9999)
        throw new Error("Las fechas exceden el rango permitido.");
      const lastDate = new Date(date);
      lastDate.setUTCMonth(date.getUTCMonth() + 1, 0);
      const last = lastDate.getUTCDate();
      const days =
        plan.frequency === "monthly"
          ? [anchor]
          : [plan.firstDay, plan.secondDay];
      for (const day of days) {
        const scheduledDate = new Date(date);
        scheduledDate.setUTCDate(Math.min(day, last));
        const scheduled = scheduledDate.toISOString().slice(0, 10);
        if (scheduled >= plan.start && rows.length < plan.count) add(scheduled);
      }
    }
  }
  return rows;
}

/** Detecta ajustes reales sobre la generación anterior, no el simple cambio de cantidad. */
export function hasInstallmentAdjustments(
  rows: Installment[],
  plan: InstallmentPlan,
): boolean {
  if (rows.some((row) => row.plannedBreakdown)) return true;
  if (!plan.appliedKey)
    return rows.length > 1 && rows.some((row) => row.remainingCents > 0);
  try {
    const values: unknown = JSON.parse(plan.appliedKey);
    if (!Array.isArray(values) || values.length !== 6) return true;
    const [count, frequency, start, firstDay, secondDay, amountCents] = values;
    if (
      typeof count !== "number" ||
      typeof frequency !== "string" ||
      typeof start !== "string" ||
      typeof firstDay !== "number" ||
      typeof secondDay !== "number" ||
      typeof amountCents !== "number"
    )
      return true;
    const original = generateInstallments({
      ...plan,
      count,
      frequency: frequency as InstallmentPlan["frequency"],
      start,
      firstDay,
      secondDay,
      amountCents,
    });
    return (
      original.length !== rows.length ||
      rows.some(
        (row, index) =>
          row.date !== original[index].date ||
          row.remainingCents !== original[index].remainingCents,
      )
    );
  } catch {
    return rows.some((row) => row.remainingCents > 0);
  }
}
