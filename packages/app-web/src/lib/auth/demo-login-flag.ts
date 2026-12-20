export function isDemoLoginEnabled(value: string | undefined = process.env.LEADWAY_DEMO_LOGIN) {
  return value === "true";
}
