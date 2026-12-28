import { relativeTime } from './relative-time.pipe';

describe('relativeTime', () => {
  const now = Date.parse('2026-12-28T12:00:00Z');

  it.each([
    ['2026-12-28T11:59:30Z', 'hace un momento'],
    ['2026-12-28T12:05:00Z', 'hace un momento'],
    ['2026-12-28T11:59:00Z', 'hace 1 minuto'],
    ['2026-12-28T10:00:00Z', 'hace 2 horas'],
    ['2026-12-27T12:00:00Z', 'hace 1 día'],
    ['2026-11-26T12:00:00Z', 'hace 1 mes'],
    ['2024-12-01T12:00:00Z', 'hace 2 años'],
    ['no-es-fecha', ''],
  ])('%s → %s', (value, expected) => {
    expect(relativeTime(value, now)).toBe(expected);
  });
});
