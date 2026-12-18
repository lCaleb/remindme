import { connectionOptions } from "../../src/lib/server/connection-options.mjs";

// Isolated PostgreSQL for QA. Never used by the application.
export function testDatabase() {
  return process.env.REMINDME_TEST_LOCAL === "1"
    ? { host:"127.0.0.1", port:55463, user:"remindme_runtime", database:"postgres", connectionTimeoutMillis:5000 }
    : connectionOptions("DATABASE_URL");
}
