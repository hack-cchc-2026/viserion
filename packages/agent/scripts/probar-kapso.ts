// Prueba manual del canal de WhatsApp con Kapso (add-live-multiuser-chat, tarea 1.1). Envía un mensaje real.
// Uso: pnpm --filter @reagenda/agent probar:kapso
// Lee KAPSO_API_KEY, KAPSO_PHONE_NUMBER_ID y KAPSO_PROVEEDOR_ACT_PROV desde ../../.env. No imprime la clave ni el número.
import { enviarWhatsApp, numeroDeProveedor } from "../src/canales/kapso.ts";

const numero = numeroDeProveedor("ACT-PROV");
if (!numero) {
  console.error("Falta KAPSO_PROVEEDOR_ACT_PROV en .env.");
  process.exit(1);
}
const texto = [
  "Hola Rosa, soy el asistente de Leadway (prueba con datos sintéticos).",
  "¿Me confirmas el despacho de la OC-1043: 120 planchas de yeso-cartón para el jueves 17 y viernes 18?",
].join(" ");

const r = await enviarWhatsApp({ to: numero, texto });
const destino = `***${numero.slice(-3)}`;
if (r.ok) {
  console.log(`ENVIADO a ${destino}. Id de Kapso: ${r.messageId ? `${r.messageId.slice(0, 12)}…` : "(sin id)"}`);
} else {
  console.error(`NO ENVIADO a ${destino}: ${r.motivo}${r.detalle ? ` (${r.detalle})` : ""}`);
  process.exit(1);
}
