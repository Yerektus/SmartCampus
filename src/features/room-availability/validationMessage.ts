// validationMessage.ts — user-facing feedback text for an Unavailable result (AC6).
// Presentation only: the booking decision always comes from checkAvailability in
// src/availability.js and is NOT changed here. Refs #1.
import { MAX_DURATION_MIN } from '@/availability';
import type { ReasonCode } from './explain/reason';

export const GENERIC_UNAVAILABLE_MESSAGE = 'This time slot is not available.';

/** Minutes between request.start and request.end, rounded UP (so 120m20s reads as 121), or null if a date is unreadable. */
export function requestDurationMinutes(request: { start: string; end: string }): number | null {
  const start = new Date(request.start).getTime();
  const end = new Date(request.end).getTime();
  if (Number.isNaN(start) || Number.isNaN(end)) return null;
  return Math.ceil((end - start) / 60000);
}

/** Message shown under an Unavailable result. Only the TOO_LONG case gets specific text. */
export function getUnavailableMessage(
  reason: ReasonCode,
  request: { start: string; end: string },
): string {
  if (reason === 'TOO_LONG') {
    const minutes = requestDurationMinutes(request);
    return (
      `Requested duration is ${minutes} minutes, which exceeds the ${MAX_DURATION_MIN}-minute maximum. ` +
      `Please shorten the booking to ${MAX_DURATION_MIN} minutes or less.`
    );
  }
  return GENERIC_UNAVAILABLE_MESSAGE;
}
