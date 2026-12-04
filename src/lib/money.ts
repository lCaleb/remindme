const formatter = new Intl.NumberFormat("es-CO", {
  style: "currency", currency: "COP", minimumFractionDigits: 0, maximumFractionDigits: 2,
});

/** Importes en centavos enteros; la conversión a número decimal es solo para mostrar. */
export function formatMoney(cents: number) {
  if (!Number.isSafeInteger(cents)) throw new RangeError("El importe debe expresarse en centavos enteros seguros.");
  const value = BigInt(Math.abs(cents));
  const fraction = String(value % BigInt(100)).padStart(2, "0").replace(/0+$/, "");
  return `${cents < 0 ? "-" : ""}${formatter.format(value / BigInt(100))}${fraction ? `,${fraction}` : ""}`;
}

export function parseMoney(text: string): { valid: true; cents: number | null } | { valid: false } {
  const value = text.trim().replace(/^\$\s*/, "").replace(/\s/g, "");
  if (!value) return { valid: true, cents: null };
  if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(value)) return { valid: false };
  const [whole, fraction = ""] = value.replaceAll(".", "").split(",");
  const cents = BigInt(whole) * BigInt(100) + BigInt(fraction.padEnd(2, "0"));
  if (cents > BigInt(Number.MAX_SAFE_INTEGER)) return { valid: false };
  return { valid: true, cents: Number(cents) };
}

