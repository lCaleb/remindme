import type { DemoState } from "../../src/lib/demo-finance";
export function initialDemo(): DemoState {
  const schedule = (day: string, cents: number, count: number) =>
    Array.from({ length: count }, (_, i) => ({
      date: `${i === 0 ? "2026-12" : `2027-${String(i).padStart(2, "0")}`}-${day}`,
      remainingCents: cents,
    }));
  return {
    version: 1,
    commitmentTypes: [],
    revision: 0,
    draft: null,
    records: [],
    reservations: [],
    counterparts: [
      {
        id: "example",
        name: "Grupo de la cadena · ejemplo",
        bank: "Bancolombia",
        reference: "0000000000 · ficticio",
        notes: "Datos de demostración. No enviar dinero.",
      },
    ],
    categories: [
      "Salario",
      "Otros ingresos",
      "Alimentación",
      "Transporte",
      "Servicios",
      "Otros gastos",
    ],
    settings: {
      dueEnabled: true,
      dueDays: 2,
      inactivityEnabled: true,
      inactivityDays: 46,
      repeatDays: 7,
    },
    forms: {},
    accounts: [
      {
        id: "bank",
        kind: "bank",
        name: "Bancolombia",
        balanceCents: 170000000,
        updated: "2026-12-04",
        reconciled: true,
      },
      {
        id: "cash",
        kind: "cash",
        name: "Efectivo",
        balanceCents: 20000000,
        updated: "2026-12-04",
        reconciled: true,
      },
    ],
    commitments: [
      {
        id: "large",
        name: "Cadena grande",
        kind: "chain",
        pinned: true,
        capitalCents: 0,
        pendingBreakdownCents: 0,
        installments: schedule("05", 50000000, 10),
      },
      {
        id: "small",
        name: "Cadena pequeña",
        kind: "chain",
        pinned: true,
        capitalCents: 0,
        pendingBreakdownCents: 0,
        installments: schedule("12", 20000000, 9),
      },
      {
        id: "card",
        name: "Tarjeta bancaria",
        kind: "bank",
        pinned: false,
        capitalCents: 379823900,
        pendingBreakdownCents: 0,
        installments: [{ date: "2026-12-16", remainingCents: 30400000 }],
      },
    ],
  };
}
