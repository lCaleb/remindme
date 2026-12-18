import type { DemoState } from "./demo-finance";

export function emptyFinance(): DemoState {
  return { version: 1, revision: 0, accounts: [], commitments: [], records: [], draft: null,
    reservations: [], counterparts: [], categories: [], commitmentTypes: [], forms: {},
    settings: { dueEnabled: true, dueDays: 2, inactivityEnabled: true, inactivityDays: 46, repeatDays: 7 } };
}
