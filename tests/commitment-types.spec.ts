import { initialDemo } from "./fixtures/initial-finance";
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { confirmPayment, kindLabel, newDraft, restoreDemo } from "../src/lib/demo-finance";
import { saveCommitment, saveCommitmentType } from "../src/lib/demo-operations";
import { choose, savedState } from "./helpers/demo";

test("tipos propios reutilizables: renombrar actualiza etiquetas sin cambiar reglas, saldos ni historial", () => {
  let state = initialDemo();
  expect(state.commitmentTypes).toEqual([]);
  state = saveCommitmentType(state, { id: "housing", name: "  Vivienda  " }, state.revision, "type-draft");
  state = saveCommitment(state, { ...state.commitments[0], typeId: "housing", typeName: "Nombre viejo" });
  state = saveCommitment(state, { ...state.commitments[2], typeId: "housing" });
  expect(state.commitments[0].kind).toBe("chain");
  expect(state.commitments[2].kind).toBe("bank");
  expect(kindLabel(state.commitments[0])).toBe("Vivienda");
  state.draft = newDraft(state, state.commitments[0].id);
  state = confirmPayment(state, false);
  state.forms["commitment-new"] = { typeId: "housing", typeName: "Vivienda", name: "Borrador conservado" };
  const original = structuredClone(state);
  const renamed = saveCommitmentType(state, { id: "housing", name: "Mi hogar" }, state.revision, "type-draft");
  expect(renamed.commitmentTypes).toEqual([{ id: "housing", name: "Mi hogar" }]);
  expect(renamed.commitments).toEqual(original.commitments.map(c => c.typeId === "housing" ? { ...c, typeName: "Mi hogar" } : c));
  expect(renamed.forms["commitment-new"]).toEqual({ typeId: "housing", typeName: "Mi hogar", name: "Borrador conservado" });
  expect(renamed.accounts).toEqual(original.accounts);
  expect(renamed.records).toEqual(original.records);
  expect(restoreDemo(JSON.stringify(renamed))).toEqual(renamed);
});

test("catálogo valida duplicados, revisión y referencias; conserva nombres anteriores sin imponer categorías", () => {
  const old = initialDemo();
  old.commitments[0].typeName = "Nombre que ya usaba";
  const serialized = JSON.parse(JSON.stringify(old));
  delete serialized.commitmentTypes;
  const restored = restoreDemo(JSON.stringify(serialized));
  expect(restored.commitmentTypes).toEqual([]);
  expect(restored.commitments[0].typeName).toBe("Nombre que ya usaba");
  expect(kindLabel(restored.commitments[1])).toBe("Sin tipo");
  const state = saveCommitmentType(restored, { id: "study", name: "Estudios" }, restored.revision, "type");
  for (const name of ["estudios", "   ", "a".repeat(51)])
    expect(() => saveCommitmentType(state, { id: "other", name }, state.revision, "type")).toThrow(/nombre/);
  expect(() => saveCommitmentType(state, { id: "study", name: "Otra cosa" }, old.revision, "type")).toThrow(/cambiaron/);
  expect(() => saveCommitment(state, { ...state.commitments[0], typeId: "missing" })).toThrow(/tipo/);
  const corrupt = { ...state, commitmentTypes: [...state.commitmentTypes, ...state.commitmentTypes] };
  expect(() => restoreDemo(JSON.stringify(corrupt))).toThrow(/tipos/);
});

for (const width of [390, 1440]) {
  test(`${width}: crear, reutilizar y editar un tipo propio fuera de las reglas del pago`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
    await page.goto("/compromisos/nuevo");
    await page.getByLabel("Nombre del compromiso", { exact: true }).fill("Estudio ficticio");
    await page.getByRole("combobox", { name: "Tipo de compromiso (opcional)", exact: true }).click();
    expect(await page.getByRole("option").allTextContents()).toEqual(["Sin tipo"]);
    await page.keyboard.press("Escape");
    await page.getByText("Crear un tipo", { exact: true }).click();
    await page.getByLabel("Nombre del tipo", { exact: true }).fill("Aprendizaje");
    await page.reload();
    await expect(page.getByLabel("Nombre del tipo", { exact: true })).toHaveValue("Aprendizaje");
    await page.getByRole("button", { name: "Revisar compromiso", exact: true }).click();
    await expect(page.getByRole("alert").filter({ hasText: "edición del tipo" })).toBeVisible();
    await page.getByRole("button", { name: "Guardar y usar tipo", exact: true }).click();
    await expect(page.getByRole("combobox", { name: "Tipo de compromiso (opcional)", exact: true })).toContainText("Aprendizaje");
    await page.getByRole("button", { name: "Editar nombre del tipo", exact: true }).click();
    await page.getByLabel("Nombre del tipo", { exact: true }).fill("No se guardará");
    await page.getByRole("button", { name: "Cancelar edición del tipo", exact: true }).click();
    expect((await savedState(page)).commitmentTypes[0].name).toBe("Aprendizaje");
    await page.getByLabel("Importe de cuota 1", { exact: true }).fill("100000");
    await page.getByRole("button", { name: "Revisar compromiso", exact: true }).click();
    await page.getByRole("button", { name: "Confirmar compromiso", exact: true }).click();
    const first = (await savedState(page)).commitments.at(-1)!;
    expect(first.typeName).toBe("Aprendizaje");
    expect(first.kind).toBe("debt");
    await page.goto("/compromisos/nuevo");
    await page.getByLabel("Nombre del compromiso", { exact: true }).fill("Segundo estudio ficticio");
    await choose(page, "Tipo de compromiso (opcional)", "Aprendizaje");
    await choose(page, "¿Qué debe hacer cada pago?", "Acumular dinero");
    await page.getByLabel("Importe de cuota 1", { exact: true }).fill("50000");
    await page.getByRole("button", { name: "Editar nombre del tipo", exact: true }).click();
    await page.getByLabel("Nombre del tipo", { exact: true }).fill("Educación");
    await page.getByRole("button", { name: "Guardar y usar tipo", exact: true }).click();
    const renamed = await savedState(page);
    expect(renamed.commitments.find(c => c.id === first.id)!.typeName).toBe("Educación");
    expect(renamed.commitments.find(c => c.id === first.id)!.kind).toBe("debt");
    await page.getByRole("button", { name: "Revisar compromiso", exact: true }).click();
    await page.getByRole("button", { name: "Confirmar compromiso", exact: true }).click();
    const saved = (await savedState(page)).commitments.at(-1)!;
    expect(saved.kind).toBe("saving");
    expect(saved.typeId).toBe(first.typeId);
    expect(saved.typeName).toBe("Educación");
    expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze()).violations).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
