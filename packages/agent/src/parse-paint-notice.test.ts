import assert from "node:assert/strict";
import test from "node:test";
import { parsePaintNotice } from "./parse-paint-notice.ts";

test("extrae un aviso completo y explícito de Diego", () => {
  assert.deepEqual(
    parsePaintNotice("P-PIN: 80 litros de pintura el 2026-12-23 a las 08:00"),
    { status: "valid", materialId: "MAT-PINTURA", quantity: 80, unit: "litro", date: "2026-12-23", time: "08:00" },
  );
});

test("pide la hora cuando Diego solo informa el día", () => {
  assert.deepEqual(
    parsePaintNotice("P-PIN: 80 litros de pintura el 2026-12-23"),
    { status: "incomplete", fields: ["hora (HH:MM)"] },
  );
});

test("un aviso repetido produce los mismos datos, sin campos inferidos", () => {
  const message = "P-PIN: 80 litros de pintura el 2026-12-23 a las 08:00";
  assert.deepEqual(parsePaintNotice(message), parsePaintNotice(message));
});

test("rechaza fecha inválida o más de un valor de hora", () => {
  assert.deepEqual(
    parsePaintNotice("P-PIN: 80 litros el 2026-02-30 a las 08:00"),
    { status: "incomplete", fields: ["fecha completa (AAAA-MM-DD o DD/MM/AAAA)"] },
  );
  assert.deepEqual(
    parsePaintNotice("P-PIN: 80 litros el 2026-12-23 a las 08:00 y luego 13:00"),
    { status: "incomplete", fields: ["hora (HH:MM)"] },
  );
});
