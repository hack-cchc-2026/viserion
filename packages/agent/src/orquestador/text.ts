const WEEKDAYS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

export const weekdayAndDay = (isoDate: string): string => {
  const [year, month, day] = isoDate.split("-").map(Number);
  return `${WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()]} ${day}`;
};

export const joinWithAnd = (items: string[]): string =>
  items.length > 1 ? `${items.slice(0, -1).join(", ")} y ${items.at(-1)}` : (items[0] ?? "");

const isWord = (unit: string): boolean => /^[a-záéíóúñ]{3,}$/i.test(unit);

const pluralOf = (unit: string): string => (/[aeiouáéíóú]$/i.test(unit) ? `${unit}s` : `${unit}es`);

export const plural = (quantity: number, unit: string): string =>
  `${quantity} ${quantity === 1 || !isWord(unit) ? unit : pluralOf(unit)}`;
