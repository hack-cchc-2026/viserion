import { test } from "node:test";
import assert from "node:assert/strict";
import { NOMBRES_HERRAMIENTAS } from "./contexto.ts";
import { ESQUEMAS_HERRAMIENTAS } from "./schemas.ts";

test("el catálogo de esquemas coincide con las herramientas cerradas", () => {
  assert.deepEqual(Object.keys(ESQUEMAS_HERRAMIENTAS).sort(), [...NOMBRES_HERRAMIENTAS].sort());
});

test("ningún inputSchema declara ni acepta role, actorId o workId (identidad solo por servidor)", () => {
  for (const [nombre, schema] of Object.entries(ESQUEMAS_HERRAMIENTAS)) {
    const keys = Object.keys(schema.shape);
    assert.ok(!keys.includes("role"), `${nombre} no debe exponer role`);
    assert.ok(!keys.includes("actorId"), `${nombre} no debe exponer actorId`);
    assert.ok(!keys.includes("workId"), `${nombre} no debe exponer workId`);
  }

  const intentoInyeccionRol = ESQUEMAS_HERRAMIENTAS.confirmar_propuesta.safeParse({
    proposalId: "PROP-P-TAB-R2",
    action: "aprobar_terreno",
    reason: "Apruebo",
    role: "site_manager",
    actorId: "ACT-TERRENO",
  });
  assert.equal(intentoInyeccionRol.success, false, "strict() debe rechazar campos de identidad inyectados");
});

test("rechaza entradas vacías o acciones fuera de enum y acepta entradas válidas", () => {
  assert.equal(ESQUEMAS_HERRAMIENTAS.revisar_partidas.safeParse({}).success, true);
  assert.equal(ESQUEMAS_HERRAMIENTAS.revisar_partidas.safeParse({ workId: "OBRA-AJENA", url: "https://example.test" }).success, false);
  assert.equal(ESQUEMAS_HERRAMIENTAS.contactar_proveedores.safeParse({ lineId: "   " }).success, false);
  assert.equal(ESQUEMAS_HERRAMIENTAS.contactar_proveedores.safeParse({ lineId: "OC-1043-L1" }).success, true);

  assert.equal(
    ESQUEMAS_HERRAMIENTAS.interpretar_respuesta_proveedor.safeParse({
      lineId: "OC-1043-L1",
      rawMessage: "70 el miércoles 23 y 50 el martes 29",
      messageId: "MSG-1",
    }).success,
    true,
  );

  assert.equal(
    ESQUEMAS_HERRAMIENTAS.redistribuir_carga.safeParse({
      workItemId: "P-TAB",
      blockedFrontId: "F-P4",
      correctionReason: "Faltan los eléctricos en piso 4",
    }).success,
    true,
  );

  assert.equal(
    ESQUEMAS_HERRAMIENTAS.notificar_usuarios.safeParse({
      kind: "emitir_oc",
      workItemId: "P-TAB",
    }).success,
    false,
  );
  assert.equal(
    ESQUEMAS_HERRAMIENTAS.notificar_usuarios.safeParse({
      kind: "despacho_sin_confirmar",
      workItemId: "P-TAB",
    }).success,
    true,
  );
});
