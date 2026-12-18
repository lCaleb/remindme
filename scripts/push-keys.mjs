import { appendFileSync } from "node:fs";
import { generateVAPIDKeys } from "web-push";
import { loadLocalEnvironment } from "../src/lib/server/connection-options.mjs";

loadLocalEnvironment();
if (process.env.VAPID_PRIVATE_KEY || process.env.VAPID_PUBLIC_KEY || process.env.VAPID_SUBJECT)
  throw new Error("Ya hay configuración VAPID. No se reemplazó.");
const { publicKey, privateKey } = generateVAPIDKeys();
appendFileSync(".env.local", `\nVAPID_PUBLIC_KEY="${publicKey}"\nVAPID_PRIVATE_KEY="${privateKey}"\nVAPID_SUBJECT="mailto:dev@remindme.invalid"\n`);
console.log("Claves locales creadas. Configura un contacto real antes del despliegue.");
