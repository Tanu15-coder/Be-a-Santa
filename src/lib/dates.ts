/** Day-only dates are YYYY-MM-DD strings, in India time. */
export function todayIST(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
}

export function addDays(day: string, days: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to.slice(0, 10)) - Date.parse(from.slice(0, 10))) / 86_400_000);
}

/** The next 26th on or after the given day. */
export function next26th(day: string): string {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(Date.UTC(year, date > 26 ? month : month - 1, 26)).toISOString().slice(0, 10);
}

export function formatDay(day: string): string {
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" }).format(
    new Date(`${day.slice(0, 10)}T00:00:00Z`),
  );
}

/** "2 days left", "Due today", "3 days late" */
export function describeDeadline(due: string, today: string): string {
  const left = daysBetween(today, due);
  if (left === 0) return "Due today";
  const count = Math.abs(left);
  return `${count} ${count === 1 ? "day" : "days"} ${left > 0 ? "left" : "late"}`;
}
