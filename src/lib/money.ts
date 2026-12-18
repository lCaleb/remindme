const formatter = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

/** Importes en centavos enteros; la conversión a número decimal es solo para mostrar. */
export function formatMoney(cents: number) {
  if (!Number.isSafeInteger(cents))
    throw new RangeError(
      "El importe debe expresarse en centavos enteros seguros.",
    );
  const value = BigInt(Math.abs(cents));
  const fraction = String(value % BigInt(100)).padStart(2, "0");
  return `${cents < 0 ? "-" : ""}${formatter.format(value / BigInt(100))}${fraction !== "00" ? `,${fraction}` : ""}`;
}

export function parseMoney(
  text: string,
): { valid: true; cents: number | null } | { valid: false } {
  const value = text
    .trim()
    .replace(/^\$\s*/, "")
    .replace(/\s/g, "");
  if (!value) return { valid: true, cents: null };
  if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(value))
    return { valid: false };
  const [whole, fraction = ""] = value.replaceAll(".", "").split(",");
  const cents = BigInt(whole) * BigInt(100) + BigInt(fraction.padEnd(2, "0"));
  if (cents > BigInt(Number.MAX_SAFE_INTEGER)) return { valid: false };
  return { valid: true, cents: Number(cents) };
}

export type MoneyInputFormat = {
  text: string;
  valid: boolean;
  cents: number | null;
  selectionStart: number;
  selectionEnd: number;
};
type MoneyEdit = {
  previousText?: string;
  inputType?: string;
  data?: string | null;
};

/** Máscara COP de edición. Conserva coma/ceros provisionales y devuelve centavos numéricos. */
export function formatMoneyInput(
  text: string,
  selectionStart = text.length,
  selectionEnd = selectionStart,
  edit: MoneyEdit = {},
): MoneyInputFormat {
  let raw = text;
  let start = selectionStart;
  let end = selectionEnd;
  const previous = edit.previousText ?? "";
  const deleting = edit.inputType?.startsWith("delete") === true;
  // Al borrar un separador de miles, borrar el dígito contiguo evita un campo aparentemente bloqueado.
  if (deleting && previous.length === raw.length + 1) {
    let common = 0;
    while (common < raw.length && previous[common] === raw[common]) common++;
    if (
      previous[common] === "." &&
      previous.slice(common + 1) === raw.slice(common)
    ) {
      const position =
        edit.inputType === "deleteContentBackward" ? start - 1 : start;
      if (/\d/.test(raw[position] ?? "")) {
        raw = raw.slice(0, position) + raw.slice(position + 1);
        if (position < start) {
          start--;
          end--;
        }
      }
    }
  }
  const value = raw
    .trim()
    .replace(/^\$\s*/, "")
    .replace(/\s/g, "");
  const invalid = (): MoneyInputFormat => ({
    text,
    valid: false,
    cents: null,
    selectionStart,
    selectionEnd,
  });
  if (!value)
    return {
      text: "",
      valid: true,
      cents: null,
      selectionStart: 0,
      selectionEnd: 0,
    };
  // Solo reparar separadores que ya estaban en la máscara durante una edición real.
  // Pegados, autofill y textos completos conservan la validación estricta de parseMoney.
  const repairGrouping =
    previous.startsWith("$") &&
    raw.startsWith("$") &&
    (deleting || (edit.inputType === "insertText" && edit.data?.length === 1));
  if (!/^[\d.]*(?:,\d{0,2})?$/.test(value)) return invalid();
  const [whole, fraction] = value.split(",");
  if (!whole.replaceAll(".", "") && fraction === undefined) return invalid();
  const normalizedWhole = repairGrouping ? whole.replaceAll(".", "") : whole;
  const parsed = parseMoney(
    `${normalizedWhole || "0"}${fraction ? `,${fraction}` : ""}`,
  );
  if (!parsed.valid || parsed.cents === null) return invalid();
  const formattedWhole = formatMoney(parsed.cents - (parsed.cents % 100));
  const formatted = `${formattedWhole}${fraction !== undefined ? `,${fraction}` : ""}`;
  const prefix = formattedWhole.search(/\d/);
  const rawComma = raw.indexOf(",");
  const wholeDigits = whole.replaceAll(".", "");
  const leadingZeros = Math.max(
    0,
    wholeDigits.length - (formattedWhole.match(/\d/g)?.length ?? 0),
  );
  const caret = (position: number) => {
    if (rawComma !== -1 && position > rawComma)
      return (
        formattedWhole.length +
        1 +
        (raw.slice(rawComma + 1, position).match(/\d/g)?.length ?? 0)
      );
    const wanted = Math.max(
      0,
      (raw.slice(0, position).match(/\d/g)?.length ?? 0) - leadingZeros,
    );
    if (wanted === 0) return prefix;
    let seen = 0;
    for (let index = prefix; index < formattedWhole.length; index++) {
      if (/\d/.test(formattedWhole[index]) && ++seen === wanted)
        return index + 1;
    }
    return formattedWhole.length;
  };
  return {
    text: formatted,
    valid: true,
    cents: parsed.cents,
    selectionStart: caret(start),
    selectionEnd: caret(end),
  };
}
