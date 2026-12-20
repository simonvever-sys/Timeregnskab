import { describe, expect, it } from 'vitest';
import { dayBarSpan, tickPosition, timeToMinutes } from './dayBar';

describe('dayBar', () => {
  it('parses times, including database seconds', () => {
    expect(timeToMinutes('08:30')).toBe(510);
    expect(timeToMinutes('08:30:00')).toBe(510);
    expect(timeToMinutes('25:00')).toBeNull();
    expect(timeToMinutes('')).toBeNull();
  });
  it('maps a normal day onto the 05–21 bar', () => {
    const span = dayBarSpan('08:00', '16:00');
    expect(span?.left).toBeCloseTo(18.75);
    expect(span?.width).toBeCloseTo(50);
  });
  it('clips spans that run past the edges and rejects invalid ones', () => {
    expect(dayBarSpan('03:00', '23:00')).toEqual({ left: 0, width: 100 });
    expect(dayBarSpan('16:00', '08:00')).toBeNull();
    expect(dayBarSpan('22:00', '23:00')).toBeNull();
    expect(dayBarSpan('', '16:00')).toBeNull();
  });
  it('places the tick marks', () => {
    expect(tickPosition(6)).toBeCloseTo(6.25);
    expect(tickPosition(18)).toBeCloseTo(81.25);
  });
});
