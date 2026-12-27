/** True when a digit was just added and the box can take no more: two digits,
    or one digit above `maxTens` (no day starts with 4, no month with 2).
    Never true while deleting, so a mistake can be corrected. */
export function dobBoxFull(before: string, after: string, maxTens: number): boolean {
  if (after.length <= before.length) return false;
  return after.length >= 2 || Number(after) > maxTens;
}
