import assert from "node:assert/strict";
import { test } from "node:test";
import { createReviewRegistry, followRun } from "./review-registry";

const later = () => new Promise((resolve) => setTimeout(resolve, 20));

test("una sola revisión por obra: la segunda se rechaza mientras la primera espera al modelo", async () => {
  const registry = createReviewRegistry<string, { ok: boolean }>();
  const first = registry.claim("OBRA", async (push) => {
    push("despacho");
    await later();
    push("contactar_proveedores");
    await later();
    return { ok: true };
  });
  assert.ok(first);
  assert.equal(registry.claim("OBRA", async () => ({ ok: true })), null);
  assert.equal(registry.isRunning("OBRA"), true);
  // Otra obra no queda bloqueada.
  assert.ok(registry.claim("OTRA", async () => ({ ok: true })));

  const seen: unknown[] = [];
  for await (const event of followRun(first)) seen.push(event);
  assert.deepEqual(seen, [{ step: "despacho" }, { step: "contactar_proveedores" }, { end: { ok: true } }]);
  assert.equal(registry.isRunning("OBRA"), false);
  assert.ok(registry.claim("OBRA", async () => ({ ok: true })));
});

test("quien se suma tarde recibe los pasos ya ocurridos", async () => {
  const registry = createReviewRegistry<string, { ok: boolean }>();
  const run = registry.claim("OBRA", async (push) => {
    push("a");
    await later();
    push("b");
    return { ok: false };
  });
  assert.ok(run);
  await later();
  const seen: unknown[] = [];
  for await (const event of followRun(run)) seen.push(event);
  assert.deepEqual(seen, [{ step: "a" }, { step: "b" }, { end: { ok: false } }]);
});
