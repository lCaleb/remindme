import type { DemoState } from "./demo-finance";

export type FinanceCommand = { action: string; args: unknown[] };
const commands = new WeakMap<DemoState, FinanceCommand>();
/** Records intent outside the state. No callback or proposed balances cross the network. */
export function trackedCommand<A extends unknown[]>(action: string, apply: (state: DemoState, ...args: A) => DemoState) {
  return (state: DemoState, ...args: A): DemoState => {
    const next = apply(state, ...args);
    commands.set(next, { action, args });
    return next;
  };
}
export const commandFor = (state: DemoState) => commands.get(state);

export function stableJson(value: unknown): string {
  return JSON.stringify(value, (_key, item) => item && typeof item === "object" && !Array.isArray(item)
    ? Object.fromEntries(Object.keys(item).sort().map(key => [key, item[key]])) : item);
}
