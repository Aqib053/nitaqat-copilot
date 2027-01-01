/** The next four calendar quarter ends after an ISO date. */
export function quarterEnds(after: string): string[] {
  const year = Number(after.slice(0, 4));
  return [year, year + 1]
    .flatMap((y) => ["03-31", "06-30", "09-30", "12-31"].map((end) => `${y}-${end}`))
    .filter((date) => date > after)
    .slice(0, 4);
}
