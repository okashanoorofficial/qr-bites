const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

/** Display only. All money stays integer cents everywhere else. */
export const centsToCurrency = (cents: number): string => usd.format(cents / 100);

/** "2:05" under an hour, "1h 04m" above it — used by the kitchen ticket timer. */
export function formatElapsedTime(startDate: Date | string, now: Date = new Date()): string {
  const elapsed = Math.max(
    0,
    Math.floor((now.getTime() - new Date(startDate).getTime()) / 1000),
  );

  const minutes = Math.floor(elapsed / 60);
  const seconds = elapsed % 60;

  if (minutes >= 60) {
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;

    return `${hours}h ${remainingMinutes}m`;
  }

  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}
