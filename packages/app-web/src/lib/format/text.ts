export function joinWithAnd(items: string[]) {
  return items.length > 1 ? `${items.slice(0, -1).join(", ")} y ${items.at(-1)}` : (items[0] ?? "");
}

export function plural(quantity: number, unit: string) {
  return `${quantity} ${quantity === 1 ? unit : `${unit}s`}`;
}
