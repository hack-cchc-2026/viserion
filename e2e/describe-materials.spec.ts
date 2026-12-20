import { expect, test } from "@playwright/test";
import { readFile, writeFile } from "node:fs/promises";

test("la ruta de obra muestra materiales y responde en móvil y escritorio", async ({ page }, testInfo) => {
  const baseURL = process.env.LEADWAY_TEST_BASE_URL;
  const session = process.env.LEADWAY_TEST_SESSION;
  test.skip(!baseURL || !session, "Requiere un servidor local con el caso cero y una sesión sintética.");
  await page.context().addCookies([{ name: "leadway_session", value: session!, url: baseURL!, httpOnly: true }]);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width: 390, height: 844 });
  const health = await page.request.get(`${baseURL}/api/health`);
  expect(health.status()).toBe(200);
  expect(await health.json()).toEqual({ ok: true, db: "sqlite" });
  const response = await page.goto(`${baseURL}/obras/OBRA-CASO-CERO`, { waitUntil: "domcontentloaded" });
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { name: "Estado de partidas" })).toBeVisible();
  await expect(page.getByRole("group", { name: "Filtrar partidas" })).toHaveCSS("display", "flex");

  const tabiques = page.locator("article[aria-labelledby='item-P-TAB']");
  await expect(tabiques.getByRole("heading", { name: "Planchas de yeso-cartón" })).toBeVisible();
  await expect(tabiques.getByRole("heading", { name: "Tornillos punta fina" })).toBeVisible();
  await expect(page.locator("article[aria-labelledby='item-P-CER']").getByText("Distribuidora Planchas Sur")).toBeVisible();
  await expect(page.locator("article[aria-labelledby='item-P-PIN']").getByText(/Suministra el subcontratista: Diego/)).toBeVisible();

  const widths = [320, 390, 768, 1024, 1440];
  const overflows: number[] = [];
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    if (await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)) overflows.push(width);
  }
  expect(overflows).toEqual([]);

  for (const theme of ["claro", "oscuro"] as const) {
    await page.evaluate((value) => document.documentElement.classList.toggle("dark", value === "oscuro"), theme);
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      await page.screenshot({ path: testInfo.outputPath(`materiales-${width}-${theme}.png`), fullPage: true });
    }
  }
  expect(errors).toEqual([]);
  const script = (await readFile(".agents/skills/verificar-interfaz/scripts/measure-screen.js", "utf8"))
    .replace(/^await /m, "");
  const measurement = await page.evaluate<string>(
    `globalThis.VERIFY_UI = { routes: ["/obras/OBRA-CASO-CERO"] };\n${script}`,
  );
  await writeFile(testInfo.outputPath("medicion.json"), measurement);
});
