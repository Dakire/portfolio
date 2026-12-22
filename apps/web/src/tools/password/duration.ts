import type { PASSWORD } from './text';

type Durations = (typeof PASSWORD)['fr']['ui']['result']['durations'];

/** Durée en mots, volontairement approximative : l'estimation ne justifie pas plus de précision. */
export function formatDuration(seconds: number, d: Durations): string {
  if (seconds < 1) return d.instant;
  if (seconds < 60) return d.seconds;
  if (seconds < 3600) return d.minutes;
  if (seconds < 86_400) return d.hours;
  if (seconds < 31_536_000) return d.days;
  const years = seconds / 31_536_000;
  if (years < 1000) return d.years(Math.round(years).toLocaleString());
  return years < 1e6 ? d.centuries : d.millennia;
}
