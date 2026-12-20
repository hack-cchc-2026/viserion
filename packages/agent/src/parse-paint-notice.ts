const DATE_PATTERN = /\b(?:20\d{2}-\d{2}-\d{2}|\d{2}\/\d{2}\/20\d{2})\b/g;
const TIME_PATTERN = /\b(?:[01]\d|2[0-3]):[0-5]\d\b/g;
const QUANTITY_PATTERN = /\b(\d+(?:[.,]\d+)?)\s*(litros?|l)\b/gi;

const uniqueMatch = (text: string, pattern: RegExp) => {
  const matches = [...text.matchAll(pattern)];
  return matches.length === 1 ? matches[0] : null;
};

const normalizeDate = (value: string) => {
  const date = value.includes("/") ? value.split("/").reverse().join("-") : value;
  const parsed = new Date(`${date}T00:00:00Z`);
  return Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date ? null : date;
};

/** Extrae solo campos explícitos de un aviso de llegada de pintura; lo ausente requiere aclaración. */
export const parsePaintNotice = (text: string) => {
  const fields: string[] = [];
  const quantityMatch = uniqueMatch(text, QUANTITY_PATTERN);
  const quantity = quantityMatch ? Number(quantityMatch[1].replace(",", ".")) : null;
  if (!/(?:\bp-pin\b|\bmat-pintura\b|\bpintura\b)/i.test(text)) fields.push("material");
  if (quantity === null || !Number.isFinite(quantity) || quantity <= 0) fields.push("cantidad y unidad");

  const dateMatch = uniqueMatch(text, DATE_PATTERN);
  const date = dateMatch?.[0] ? normalizeDate(dateMatch[0]) : null;
  if (!date) fields.push("fecha completa (AAAA-MM-DD o DD/MM/AAAA)");

  const timeMatch = uniqueMatch(text, TIME_PATTERN);
  const time = timeMatch?.[0] ?? null;
  if (!time) fields.push("hora (HH:MM)");

  return fields.length > 0
    ? { status: "incomplete" as const, fields }
    : { status: "valid" as const, materialId: "MAT-PINTURA", quantity: quantity as number, unit: "litro", date: date as string, time: time as string };
};
