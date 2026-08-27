/** Utilities for clock math. All "minutes" values are minutes from midnight. */

export function parseClock(hhmm: string): number {
  const [h, m] = hhmm.split(':').map((n) => parseInt(n, 10));
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

export function toInputClock(mins: number): string {
  const m = (Math.round(mins) % 1440 + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

export function fmtClock(mins: number): string {
  const m = (Math.round(mins) % 1440 + 1440) % 1440;
  const h24 = Math.floor(m / 60);
  const min = m % 60;
  const suffix = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(min).padStart(2, '0')} ${suffix}`;
}

export function fmtClockShort(mins: number): string {
  const m = (Math.round(mins) % 1440 + 1440) % 1440;
  const h24 = Math.floor(m / 60);
  const min = m % 60;
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(min).padStart(2, '0')}`;
}

export function fmtDuration(mins: number): string {
  const total = Math.max(0, Math.round(mins));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function fmtDurationSigned(mins: number): string {
  const sign = mins > 0 ? '+' : mins < 0 ? '−' : '';
  return `${sign}${fmtDuration(Math.abs(mins))}`;
}

export function fmtStopwatch(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor(total % 3600 / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function minutesFromEpoch(epoch: number): number {
  const d = new Date(epoch);
  return d.getHours() * 60 + d.getMinutes();
}

export function nowMinutes(): number {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60;
}

export function isoDate(d: Date = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function fmtDate(iso: string): string {
  const [y, m, d] = iso.split('-').map((n) => parseInt(n, 10));
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function fmtWeekday(iso: string): string {
  const [y, m, d] = iso.split('-').map((n) => parseInt(n, 10));
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'short' });
}

export function fmtTimeOfDay(epoch: number): string {
  return fmtClock(minutesFromEpoch(epoch));
}

export function calcAvailableEndMin(
  startMin: number,
  availableHours: number,
  breakEveryMin = 120,
  breakLengthMin = 30
): { endMin: number; netWorkMins: number; breakMins: number; breakCount: number } {
  const windowMins = availableHours * 60;
  const endMin = startMin + windowMins;

  if (breakEveryMin <= 0 || breakLengthMin <= 0 || windowMins <= 0) {
    return { endMin, netWorkMins: windowMins, breakMins: 0, breakCount: 0 };
  }

  let remaining = windowMins;
  let currentWorkChunk = 0;
  let netWorkMins = 0;
  let breakMins = 0;
  let breakCount = 0;

  while (remaining > 0) {
    if (currentWorkChunk < breakEveryMin) {
      const timeToNextBreak = breakEveryMin - currentWorkChunk;
      const workAdded = Math.min(remaining, timeToNextBreak);
      netWorkMins += workAdded;
      currentWorkChunk += workAdded;
      remaining -= workAdded;
    } else {
      const breakAdded = Math.min(remaining, breakLengthMin);
      breakMins += breakAdded;
      breakCount++;
      currentWorkChunk = 0;
      remaining -= breakAdded;
    }
  }

  return { endMin, netWorkMins, breakMins, breakCount };
}

export function fmtAvailableEndHint(
  startMin: number,
  availableHours: number,
  breakEveryMin = 120,
  breakLengthMin = 30
): string {
  const { endMin, netWorkMins, breakMins } = calcAvailableEndMin(
    startMin,
    availableHours,
    breakEveryMin,
    breakLengthMin
  );
  if (breakMins > 0) {
    return `Ends at ${fmtClock(endMin)} (${fmtDuration(netWorkMins)} work + ${fmtDuration(breakMins)} break)`;
  }
  return `Ends at ${fmtClock(endMin)}`;
}