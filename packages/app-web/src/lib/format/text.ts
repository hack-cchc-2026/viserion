export function joinWithAnd(items: string[]) {
  return items.length > 1 ? `${items.slice(0, -1).join(", ")} y ${items.at(-1)}` : (items[0] ?? "");
}

export function plural(quantity: number, unit: string) {
  return `${quantity} ${quantity === 1 ? unit : `${unit}s`}`;
}

const UNIT_SYMBOLS: Record<string, string> = { m: "m", m2: "m²", m3: "m³", kg: "kg", l: "l", ml: "ml" };

export function quantityWithUnit(quantity: number, unit: string) {
  const symbol = UNIT_SYMBOLS[unit.toLowerCase()];
  return symbol ? `${quantity} ${symbol}` : plural(quantity, unit);
}
