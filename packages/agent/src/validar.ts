// Validación propia de lo que extrae el modelo: el modelo propone y este código decide.
// Función pura: no consulta la base, el modelo ni el reloj real.
// Reglas: RN4 (la promesa no sube el stock) y RN10 (ambigüedad, exceso o dato ausente → aclaración).
// Escenarios: «Respuesta parcial», «Ambigüedad», «Hora informada», «Dato ausente del mensaje»
// e «Instrucción ajena al suministro» de supply-confirmation.
import {
  Compromiso,
  ContextoLinea,
  ExtraccionModelo,
  MensajeProveedor,
  type Motivo,
  type ResultadoInterpretacion,
  type Tramo,
} from "./compromiso.ts";

const DIAS = ["domingo", "lunes", "martes", "miercoles", "jueves", "viernes", "sabado"];

// Palabras de duda: con cualquiera se pide aclaración, diga lo que diga el modelo.
const DUDA =
  /\b(quiza|quizas|tal vez|talvez|a lo mejor|posiblemente|probablemente|puede que|capaz que|ojala|aprox|aproximadamente|mas o menos|no se si|no estoy seguro)\b/;

function normalizar(texto: string): string {
  return texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

// El número aparece suelto en el texto (no como parte de 700 ni de 1.70). Acepta 2.5 o 2,5.
function contieneNumero(texto: string, n: number): boolean {
  const cifra = String(n).replace(".", "[.,]");
  return new RegExp(`(?<![\\d.,])0?${cifra}(?![.,]\\d|\\d)`).test(texto);
}

function singular(unidad: string): string {
  const u = normalizar(unidad).trim();
  if (u.endsWith("es") && u.length > 4) return u.slice(0, -2);
  if (u.endsWith("s")) return u.slice(0, -1);
  return u;
}

function partes(fecha: string): [number, number, number] {
  const [a, m, d] = fecha.split("-").map(Number);
  return [a, m, d];
}

function fechaValida(fecha: string): boolean {
  const [a, m, d] = partes(fecha);
  const f = new Date(Date.UTC(a, m - 1, d));
  return f.getUTCFullYear() === a && f.getUTCMonth() === m - 1 && f.getUTCDate() === d;
}

function diaDeSemana(fecha: string): string {
  const [a, m, d] = partes(fecha);
  return DIAS[new Date(Date.UTC(a, m - 1, d)).getUTCDay()];
}

function validarTramo(
  t: ExtraccionModelo["tramos"][number],
  i: number,
  texto: string,
  ctx: ContextoLinea,
  motivos: Motivo[],
): Tramo | null {
  const n = `Tramo ${i + 1}`;
  const antes = motivos.length;

  if (t.tentative) motivos.push({ codigo: "tentativo", detalle: `${n}: el remitente no lo da por seguro.` });

  if (t.quantity === null || !Number.isFinite(t.quantity) || t.quantity <= 0) {
    motivos.push({ codigo: "cantidad_invalida", detalle: `${n}: sin cantidad positiva.` });
  } else if (!contieneNumero(texto, t.quantity)) {
    motivos.push({ codigo: "cantidad_no_en_mensaje", detalle: `${n}: ${t.quantity} no aparece en el mensaje.` });
  }

  const unidad = t.unit ?? ctx.unit;
  if (singular(unidad) !== singular(ctx.unit)) {
    motivos.push({ codigo: "unidad_incompatible", detalle: `${n}: «${unidad}» no corresponde a «${ctx.unit}».` });
  }

  if (t.date === null || !fechaValida(t.date)) {
    motivos.push({ codigo: "fecha_faltante", detalle: `${n}: sin fecha inequívoca.` });
  } else {
    const dia = partes(t.date)[2];
    if (!contieneNumero(texto, dia)) {
      motivos.push({ codigo: "fecha_no_en_mensaje", detalle: `${n}: el día ${dia} no aparece en el mensaje.` });
    }
    for (const m of texto.matchAll(/\b(lunes|martes|miercoles|jueves|viernes|sabado|domingo)\s+(\d{1,2})\b/g)) {
      if (Number(m[2]) === dia && m[1] !== diaDeSemana(t.date)) {
        motivos.push({
          codigo: "fecha_inconsistente",
          detalle: `${n}: el mensaje dice ${m[1]} ${dia}, pero ${t.date} es ${diaDeSemana(t.date)}.`,
        });
      }
    }
    if (t.date < ctx.today) {
      motivos.push({ codigo: "fecha_pasada", detalle: `${n}: ${t.date} es anterior a ${ctx.today}.` });
    }
  }

  if (t.time !== null) {
    const [h, min] = t.time.split(":").map(Number);
    const enTexto =
      min === 0
        ? contieneNumero(texto, h) || (h > 12 && contieneNumero(texto, h - 12))
        : texto.includes(t.time) || texto.includes(`${h}:${t.time.slice(3)}`);
    if (!enTexto) {
      motivos.push({ codigo: "hora_no_en_mensaje", detalle: `${n}: la hora ${t.time} no aparece en el mensaje.` });
    }
  }

  if (motivos.length > antes || t.quantity === null || t.date === null) return null;
  return { quantity: t.quantity, unit: ctx.unit, date: t.date, time: t.time };
}

// Fuente de la evidencia del compromiso: el chat interno del proveedor.
const FUENTE = "chat_interno_proveedor";

export function validarCompromiso(
  mensaje: MensajeProveedor,
  contexto: ContextoLinea,
  salidaModelo: unknown,
): ResultadoInterpretacion {
  const msg = MensajeProveedor.parse(mensaje);
  const ctx = ContextoLinea.parse(contexto);

  const resultado = (
    status: Compromiso["status"],
    tranches: Tramo[],
    motivos: Motivo[],
    instruccionesIgnoradas: string[],
  ): ResultadoInterpretacion => ({
    compromiso: Compromiso.parse({
      contractVersion: "1.1",
      eventId: msg.eventId,
      workId: ctx.workId,
      revision: ctx.revision,
      lineId: ctx.lineId,
      materialId: ctx.materialId,
      supplierId: ctx.supplierId,
      original: msg.original,
      tranches,
      status,
      clarificationReason: motivos.length > 0 ? motivos.map((m) => m.detalle).join(" ") : null,
      evidence: {
        workId: ctx.workId,
        revision: ctx.revision,
        source: FUENTE,
        sourceRecordId: msg.messageId,
        observedAt: msg.receivedAt,
        receivedAt: msg.receivedAt,
        reportedBy: ctx.supplierId,
        // Un compromiso por aclarar no está verificado: queda pendiente hasta la aclaración.
        verificationStatus: status === "confirmado" ? "verificado" : "pendiente",
        validUntil: null,
      },
    }),
    motivos,
    instruccionesIgnoradas,
  });

  const extraccion = ExtraccionModelo.safeParse(salidaModelo);
  if (!extraccion.success) {
    return resultado(
      "por_aclarar",
      [],
      [{ codigo: "extraccion_invalida", detalle: "La salida del modelo no cumple el esquema." }],
      [],
    );
  }

  const { tramos, instruccionesAjenas } = extraccion.data;
  const texto = normalizar(msg.original);
  const motivos: Motivo[] = [];

  if (DUDA.test(texto)) motivos.push({ codigo: "tentativo", detalle: "El mensaje expresa duda." });
  if (tramos.length === 0) motivos.push({ codigo: "sin_tramos", detalle: "No se encontró ninguna entrega." });

  const aceptados = tramos
    .map((t, i) => validarTramo(t, i, texto, ctx, motivos))
    .filter((t): t is Tramo => t !== null);

  const total = aceptados.reduce((s, t) => s + t.quantity, 0);
  if (total > ctx.openBalance) {
    motivos.push({
      codigo: "excede_saldo",
      detalle: `Se prometen ${total} ${ctx.unit} y el saldo abierto es ${ctx.openBalance}.`,
    });
  }

  // Basta un motivo para no aceptar ningún tramo: no se confirman respuestas a medias.
  if (motivos.length > 0) return resultado("por_aclarar", [], motivos, instruccionesAjenas);
  return resultado("confirmado", aceptados, [], instruccionesAjenas);
}
