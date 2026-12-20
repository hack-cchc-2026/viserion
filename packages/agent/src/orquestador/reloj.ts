// Reloj simulado de la obra: suma minutos a un instante ISO conservando su desfase (-03:00).
export function sumarMinutos(iso: string, minutos: number): string {
  const desfase = /([+-])(\d{2}):(\d{2})$/.exec(iso);
  const minutosDesfase = desfase ? (desfase[1] === "-" ? -1 : 1) * (Number(desfase[2]) * 60 + Number(desfase[3])) : 0;
  const local = new Date(Date.parse(iso) + (minutos + minutosDesfase) * 60_000).toISOString().slice(0, 19);
  return `${local}${desfase ? desfase[0] : "Z"}`;
}
