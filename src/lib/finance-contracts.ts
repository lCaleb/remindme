import { withinLimit } from "./finance-validation";

/** SQL/HTTP use exact decimal text. Domain and MoneyInput continue using integer cents. */
export function centsToDecimal(value: number): string {
  if (!withinLimit(value)) throw new Error("Importe fuera del límite permitido.");
  const cents = BigInt(value);
  return `${cents / BigInt(100)}.${String(cents % BigInt(100)).padStart(2, "0")}`;
}

export function decimalToCents(value: unknown): number {
  if (typeof value !== "string" || !/^(0|[1-9]\d{0,10})(\.\d{1,2})?$/.test(value)) {
    throw new Error("El importe debe ser decimal sin formato y con hasta dos decimales.");
  }
  const [whole, fraction = ""] = value.split(".");
  const cents = BigInt(whole) * BigInt(100) + BigInt(fraction.padEnd(2, "0"));
  const number = Number(cents);
  if (!withinLimit(number)) throw new Error("Importe fuera del límite permitido.");
  return number;
}
