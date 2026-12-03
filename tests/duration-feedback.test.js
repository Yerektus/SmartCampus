// tests/duration-feedback.test.js — regression tests for Issue #2 (121-minute request).
// Booking decisions come from src/availability.js and are unchanged; these tests pin
// the 0/120/121-minute boundary and the improved feedback text from Issue #1.
import { describe, it, expect } from 'vitest';
import { checkAvailability } from '../src/availability.js';
import { getReasonCode } from '../src/features/room-availability/explain/reason';
import {
  getUnavailableMessage,
  requestDurationMinutes,
  GENERIC_UNAVAILABLE_MESSAGE,
} from '../src/features/room-availability/validationMessage';

const NOW = new Date('2026-11-02T08:00:00'); // fixed clock
const room = (blocked = false) => ({ id: 'A-101', blocked });
const bookings = () => [
  { start: '2026-11-02T14:00:00', end: '2026-11-02T15:00:00' },
  { start: '2026-11-02T10:00:00', end: '2026-11-02T11:00:00' },
]; // fresh fictional fixture each time

const r121 = { start: '2026-11-02T16:00:00', end: '2026-11-02T18:01:00' };

describe('Duration feedback (Issues #1, #2)', () => {
  it('TC-12 AC2: rejects a 0-minute request', () => {
    const r = { start: '2026-11-02T16:00:00', end: '2026-11-02T16:00:00' };
    expect(checkAvailability(room(), bookings(), r, NOW)).toBe('Unavailable');
    expect(getReasonCode(room(), bookings(), r, NOW)).toBe('INVALID_TIME');
  });

  it('TC-13 AC2: still allows exactly 120 minutes', () => {
    const r = { start: '2026-11-02T16:00:00', end: '2026-11-02T18:00:00' };
    expect(checkAvailability(room(), bookings(), r, NOW)).toBe('Available');
    expect(getReasonCode(room(), bookings(), r, NOW)).toBe('FREE');
  });

  it('TC-14 AC2/AC6: rejects 121 minutes with a specific duration message', () => {
    expect(checkAvailability(room(), bookings(), r121, NOW)).toBe('Unavailable');
    const reason = getReasonCode(room(), bookings(), r121, NOW);
    expect(reason).toBe('TOO_LONG');
    expect(requestDurationMinutes(r121)).toBe(121);
    expect(getUnavailableMessage(reason, r121)).toBe(
      'Requested duration is 121 minutes, which exceeds the 120-minute maximum. ' +
        'Please shorten the booking to 120 minutes or less.',
    );
  });

  it('TC-15 AC3/AC4: other unavailable reasons keep the generic message', () => {
    const overlap = { start: '2026-11-02T10:30:00', end: '2026-11-02T11:30:00' };
    const free = { start: '2026-11-02T16:00:00', end: '2026-11-02T17:00:00' };
    expect(getUnavailableMessage(getReasonCode(room(), bookings(), overlap, NOW), overlap)).toBe(
      GENERIC_UNAVAILABLE_MESSAGE,
    );
    expect(getUnavailableMessage(getReasonCode(room(true), bookings(), free, NOW), free)).toBe(
      GENERIC_UNAVAILABLE_MESSAGE,
    );
  });

  it('TC-16 AC5: a 121-minute check does not modify the bookings array', () => {
    const data = bookings();
    const snapshot = structuredClone(data);
    checkAvailability(room(), data, r121, NOW);
    getReasonCode(room(), data, r121, NOW);
    expect(data).toEqual(snapshot);
  });

  it('TC-17 AC6 (AI-1): 120 min 20 s never reads as "120 minutes exceeds 120"', () => {
    const r = { start: '2026-11-02T16:00:00', end: '2026-11-02T18:00:20' };
    expect(checkAvailability(room(), bookings(), r, NOW)).toBe('Unavailable');
    expect(requestDurationMinutes(r)).toBe(121);
    expect(getUnavailableMessage(getReasonCode(room(), bookings(), r, NOW), r)).toContain('121 minutes');
  });
});
