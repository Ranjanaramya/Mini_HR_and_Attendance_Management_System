import { env } from '../config/env';

export function formatWorkDate(date: Date, timeZone = env.APP_TIMEZONE): string {
  // en-CA produces YYYY-MM-DD consistently
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(date);
}

export function formatTimeDisplay(date: Date | null, timeZone = env.APP_TIMEZONE): string {
  if (!date) return 'Active';
  return new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  }).format(date);
}

export function getCurrentMonthString(now = new Date(), timeZone = env.APP_TIMEZONE): string {
  return formatWorkDate(now, timeZone).slice(0, 7);
}

export function getMonthDateRange(monthStr: string): {
  month: string;
  year: number;
  monthNumber: number;
  startDate: string;
  endDate: string;
  daysInMonth: number;
} {
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(monthStr);
  if (!match) {
    throw new Error('Month must be in YYYY-MM format');
  }
  const year = Number(match[1]);
  const monthNumber = Number(match[2]);
  const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const paddedMonth = String(monthNumber).padStart(2, '0');
  const paddedLastDay = String(daysInMonth).padStart(2, '0');

  return {
    month: `${year}-${paddedMonth}`,
    year,
    monthNumber,
    startDate: `${year}-${paddedMonth}-01`,
    endDate: `${year}-${paddedMonth}-${paddedLastDay}`,
    daysInMonth
  };
}

export function getLastNDates(days: number, now = new Date(), timeZone = env.APP_TIMEZONE): string[] {
  const result: string[] = [];
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const d = new Date(now.getTime() - offset * 24 * 60 * 60 * 1000);
    result.push(formatWorkDate(d, timeZone));
  }
  return result;
}

export function computeDurationBreakdown(totalSeconds: number): {
  totalSeconds: number;
  totalMinutes: number;
  totalHours: number;
  formatted: string;
} {
  const safeSeconds = Math.max(0, Math.round(totalSeconds));
  const totalMinutes = Math.round(safeSeconds / 60);
  const totalHours = Number((safeSeconds / 3600).toFixed(2));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;

  let formatted: string;
  if (hours > 0) {
    formatted = `${hours}h ${String(minutes).padStart(2, '0')}m`;
  } else if (minutes > 0) {
    formatted = `${minutes}m ${String(seconds).padStart(2, '0')}s`;
  } else {
    formatted = `${seconds}s`;
  }

  return {
    totalSeconds: safeSeconds,
    totalMinutes,
    totalHours,
    formatted
  };
}
