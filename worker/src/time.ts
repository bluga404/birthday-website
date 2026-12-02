export const REVEAL_AT = Date.parse('2026-12-06T17:00:00.000Z');
export const WISHES_CLOSE_AT = Date.parse('2026-12-06T15:00:00.000Z');
export const CLEANUP_AT = Date.parse('2027-01-05T17:00:00.000Z');

export function hasRevealed(now: number): boolean {
  return now >= REVEAL_AT;
}

export function wishesAreOpen(now: number): boolean {
  return now < WISHES_CLOSE_AT;
}

export function shouldCleanUp(now: number): boolean {
  return now >= CLEANUP_AT;
}
