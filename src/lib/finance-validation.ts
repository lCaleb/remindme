/** Validaciones compartidas del demo; importes en centavos enteros. */
export const validDate = (date: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(date) &&
  !Number.isNaN(Date.parse(date)) &&
  new Date(`${date}T12:00:00Z`).toISOString().slice(0, 10) === date;
export const validAmount = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
// Acota el demo para que sumas, diferencias y desgloses se mantengan exactos.
export const withinLimit = (value: unknown): value is number =>
  validAmount(value) && value <= 1000000000000;
