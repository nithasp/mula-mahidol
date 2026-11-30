export const TIMETABLE_START = '08:00';
export const TIMETABLE_END = '20:00';
export const SLOT_MINUTES = 30;

const HH_MM = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const isClockTime = (value: string): boolean => HH_MM.test(value);

export function toMinutes(value: string): number {
  const match = HH_MM.exec(value);
  if (!match) throw new Error(`[time] "${value}" is not HH:MM`);
  return Number(match[1]) * 60 + Number(match[2]);
}

export function fromMinutes(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(rest).padStart(2, '0')}`;
}

export const durationHours = (startTime: string, endTime: string): number =>
  (toMinutes(endTime) - toMinutes(startTime)) / 60;

export const overlaps = (aStart: string, aEnd: string, bStart: string, bEnd: string): boolean =>
  toMinutes(aStart) < toMinutes(bEnd) && toMinutes(bStart) < toMinutes(aEnd);
