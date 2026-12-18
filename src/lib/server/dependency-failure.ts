import { databaseErrorCode } from "./connection-options.mjs";

export type DependencyStage = "session" | "database_connect" | "database_transaction";

/** Keep a safe diagnostic, never the driver's message, URL, query or credentials. */
export class DependencyFailure extends Error {
  readonly code: string;
  constructor(readonly stage: DependencyStage, error: unknown) {
    super("No se pudo completar la consulta al servicio.");
    const status = error && typeof error === "object" && "status" in error ? error.status : undefined;
    this.code = typeof status === "number" && Number.isInteger(status) && status >= 400 && status <= 599
      ? `HTTP_${status}` : databaseErrorCode(error);
  }
}
