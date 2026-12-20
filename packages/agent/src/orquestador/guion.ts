// [R] SIMULACIÓN DE LA DEMO. Rosa (proveedor) no tiene sesión: solo administración y terreno
// pueden ingresar (spec demo-role-access). Mientras no se acuerde en OpenSpec un campo para
// simular su respuesta, al revisar se usa el texto del guion del caso cero (mock 03 de S0), que
// pasa por el intérprete real. No es una respuesta real de un proveedor.
export type RespuestaGuionada = {
  messageId: string;
  eventId: string;
  texto: string;
  // Minutos después de la consulta, en el reloj simulado.
  minutosDespues: number;
};

const GUION: Record<string, RespuestaGuionada> = {
  "OBRA-CASO-CERO|OC-1043-L1|ACT-PROV": {
    messageId: "MSG-PROV-01",
    eventId: "EVT-COMP-OC1043-01",
    texto: "Hola, de la OC-1043 les puedo mandar 70 planchas el miércoles 23 y las otras 50 el martes 29.",
    minutosDespues: 15,
  },
};

export function respuestaGuionada(workId: string, lineId: string, supplierId: string | null): RespuestaGuionada | null {
  return GUION[`${workId}|${lineId}|${supplierId}`] ?? null;
}
