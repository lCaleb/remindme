import type { Account } from "./demo-finance";
import { accountKinds } from "./demo-finance";

export function accountDetails(input: Pick<Account, "id" | "name" | "kind">, accounts: Account[]) {
  const name = input.name.trim();
  if (!name || name.length > 60 || accounts.some((account) => account.id !== input.id && account.name.toLocaleLowerCase("es-CO") === name.toLocaleLowerCase("es-CO"))) {
    throw new Error("Escribe un nombre de cuenta nuevo, sin repetir otra cuenta.");
  }
  if (!input.kind || !Object.hasOwn(accountKinds, input.kind)) {
    throw new Error("Elige si es cuenta bancaria, billetera digital o efectivo.");
  }
  return { name, kind: input.kind };
}
