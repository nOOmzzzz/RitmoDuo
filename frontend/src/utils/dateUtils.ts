export function localTodayISO(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60 * 1000);
  return local.toISOString().slice(0, 10);
}

export function offsetDateISO(daysOffset = 0): string {
  const now = new Date();
  now.setDate(now.getDate() + daysOffset);
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60 * 1000);
  return local.toISOString().slice(0, 10);
}

export function formatDateHeading(iso: string, today: string): string {
  if (iso === today) return "Hoy";
  const d = new Date(`${iso}T12:00:00`);
  return d.toLocaleDateString("es-ES", {
    weekday: "long",
    day: "numeric",
    month: "short",
  });
}

export function shortDayLetter(iso: string): string {
  const d = new Date(`${iso}T12:00:00`);
  return d.toLocaleDateString("es-ES", { weekday: "narrow" }).toUpperCase();
}
