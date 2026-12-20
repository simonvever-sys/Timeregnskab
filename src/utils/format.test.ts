import { describe, expect, it } from 'vitest';
import { formatHours, formatSigned, formatWeekRange, greetingForHour } from './format';

describe('format', () => {
  it('formats hours with Danish decimals', () => {
    expect(formatHours(7.5)).toBe('7,5');
    expect(formatHours(37)).toBe('37,0');
    expect(formatHours(7.25)).toBe('7,25');
  });
  it('signs positive values only', () => {
    expect(formatSigned(1.5)).toBe('+1,5');
    expect(formatSigned(0)).toBe('0,0');
    expect(formatSigned(-2)).toContain('2,0');
  });
  it('greets by time of day', () => {
    expect(greetingForHour(3)).toBe('God nat');
    expect(greetingForHour(8)).toBe('God morgen');
    expect(greetingForHour(13)).toBe('God dag');
    expect(greetingForHour(19)).toBe('God aften');
  });
  it('labels a week range', () => {
    expect(formatWeekRange(new Date(2026, 11, 14), new Date(2026, 11, 20))).toBe('14.–20. dec.');
    expect(formatWeekRange(new Date(2026, 10, 30), new Date(2026, 11, 6))).toContain('–');
  });
});
