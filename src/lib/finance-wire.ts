import { centsToDecimal, decimalToCents } from "./finance-contracts";

/** Explicit Cents fields retain their names; their wire values are exact COP decimal text. */
function map(value: unknown, encode: boolean, depth: number, key = ""): unknown {
  if (depth > 40) throw new Error("Los datos tienen demasiados niveles.");
  if (key.endsWith("Cents") && value !== null && value !== undefined) return encode ? centsToDecimal(value as number) : decimalToCents(value);
  if (Array.isArray(value)) return value.map(item => map(item, encode, depth + 1));
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([name, item]) => {
    if (["__proto__", "constructor", "prototype"].includes(name)) throw new Error("Campo no permitido.");
    // Unconfirmed form fields are opaque UI data, not financial amounts.
    return [name, name === "forms" ? item : map(item, encode, depth + 1, name)];
  }));
  return value;
}
export const encodeFinance = (value: unknown) => map(value, true, 0);
export const decodeFinance = <T>(value: unknown): T => map(value, false, 0) as T;
