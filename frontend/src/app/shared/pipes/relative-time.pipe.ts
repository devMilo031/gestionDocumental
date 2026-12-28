import { Pipe, PipeTransform } from '@angular/core';

const MINUTE = 60;
const UNITS: readonly [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 24 * 60 * MINUTE],
  ['month', 30 * 24 * 60 * MINUTE],
  ['day', 24 * 60 * MINUTE],
  ['hour', 60 * MINUTE],
  ['minute', MINUTE],
];
const FORMATTER = new Intl.RelativeTimeFormat('es');

/** "hace 2 horas" para una fecha ISO; menos de un minuto (o futura) es "hace un momento". */
export function relativeTime(value: string, now = Date.now()): string {
  const seconds = (now - new Date(value).getTime()) / 1000;
  if (Number.isNaN(seconds)) {
    return '';
  }
  const unit = UNITS.find(([, size]) => seconds >= size);
  return unit
    ? FORMATTER.format(-Math.floor(seconds / unit[1]), unit[0])
    : 'hace un momento';
}

/** Fecha relativa para listas; acompáñala de la fecha completa en un `matTooltip`. */
@Pipe({ name: 'relativeTime' })
export class RelativeTimePipe implements PipeTransform {
  transform(value: string): string {
    return relativeTime(value);
  }
}
