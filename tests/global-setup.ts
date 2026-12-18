import { mkdir, writeFile } from "node:fs/promises";
import { initialDemo } from "./fixtures/initial-finance";
import { DEMO_KEY } from "../src/lib/demo-finance";

export default async function setup() {
  await mkdir("test-results", { recursive: true });
  await writeFile("test-results/finance-fixture.json", JSON.stringify({ cookies: [], origins: [{ origin: "http://127.0.0.1:3218", localStorage: [{ name: DEMO_KEY, value: JSON.stringify(initialDemo()) }] }] }));
}
