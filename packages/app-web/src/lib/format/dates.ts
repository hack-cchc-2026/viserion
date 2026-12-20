const TIMEZONE = "America/Santiago";

const dayFormat = new Intl.DateTimeFormat("es-CL", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const timeFormat = new Intl.DateTimeFormat("es-CL", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: TIMEZONE });
const localDateFormat = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: TIMEZONE });

function dateParts(isoDate: string) {
  const parts = dayFormat.formatToParts(new Date(`${isoDate}T00:00:00Z`));
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((item) => item.type === type)?.value ?? "";
  return { weekday: part("weekday"), day: part("day"), month: part("month") };
}

export function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function weekdayOf(isoDate: string) {
  return dateParts(isoDate).weekday;
}

export function shortDay(isoDate: string) {
  const { weekday, day } = dateParts(isoDate);
  return `${weekday.slice(0, 3)} ${day}`;
}

export function longDay(isoDate: string) {
  const { weekday, day } = dateParts(isoDate);
  return `${weekday} ${day}`;
}

export function fullDay(isoDate: string) {
  const { weekday, day, month } = dateParts(isoDate);
  return `${capitalize(weekday)} ${day} de ${month}`;
}

export function localDateOf(instant: string) {
  return localDateFormat.format(new Date(instant));
}

export function timeOf(instant: string) {
  return timeFormat.format(new Date(instant));
}

export function dayAndTime(instant: string) {
  return `${longDay(localDateOf(instant))}, ${timeOf(instant)}`;
}

const shortDateFormat = new Intl.DateTimeFormat("es-CL", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export function shortDate(isoDate: string) {
  return shortDateFormat.format(new Date(`${isoDate}T00:00:00Z`));
}
