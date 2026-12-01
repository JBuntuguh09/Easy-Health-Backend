/**
 * Date/time helpers shared by StaffSchedule, StaffAvailability and
 * Appointment.
 *
 * Schedule times are wall-clock "HH:mm" and dates are "YYYY-MM-DD". They
 * are interpreted in UTC, which matches local time in Ghana (GMT+0, no
 * daylight saving). If the app is used in another timezone, convert here.
 */

export const MINUTES_PER_DAY = 1440;
const MINUTES_PER_WEEK = 7 * MINUTES_PER_DAY;
const MS_PER_DAY = MINUTES_PER_DAY * 60_000;

export interface Interval {
  start: Date;
  end: Date;
}

/**
 * Either a weekly pattern (recurring on dayOfWeek between effectiveFrom/To)
 * or a single date. An endTime ≤ startTime runs past midnight.
 */
export interface TimePattern {
  recurring: boolean;
  dayOfWeek?: number | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  date?: string | null;
  startTime: string;
  endTime: string;
}

export interface Occurrence extends Interval {
  /** Date the occurrence starts on */
  date: string;
}

/** "08:00:00" (Postgres time) → "08:00" */
export function normaliseTime(time?: string | null): string | undefined {
  return time ? time.slice(0, 5) : undefined;
}

/** TypeORM column transformer: store as-is, read back as "HH:mm". */
export const timeColumnTransformer = {
  to: (value?: string | null) => value,
  from: (value?: string | null) => (value ? value.slice(0, 5) : value),
};

export function toMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return toIsoDate(d);
}

export function daysBetween(from: string, to: string): number {
  return Math.round(
    (new Date(`${to}T00:00:00Z`).getTime() -
      new Date(`${from}T00:00:00Z`).getTime()) /
      MS_PER_DAY,
  );
}

/** 0 = Sunday … 6 = Saturday */
export function dayOfWeek(date: string): number {
  return new Date(`${date}T00:00:00Z`).getUTCDay();
}

export function atTime(date: string, time: string): Date {
  return new Date(`${date}T${time.slice(0, 5)}:00Z`);
}

/** Midnight-to-midnight interval covering `from`..`to` (inclusive days). */
export function wholeDays(from: string, to: string = from): Interval {
  return {
    start: new Date(`${from}T00:00:00Z`),
    end: new Date(`${addDays(to, 1)}T00:00:00Z`),
  };
}

/** Shift starting on `date`; an end at/before the start rolls to the next day. */
export function shiftInterval(
  date: string,
  startTime: string,
  endTime: string,
): Interval {
  const start = atTime(date, startTime);
  let end = atTime(date, endTime);
  if (end <= start) end = new Date(end.getTime() + MS_PER_DAY);
  return { start, end };
}

/** Length in minutes, treating end ≤ start as running past midnight. */
export function durationMinutes(startTime: string, endTime: string): number {
  const diff = toMinutes(endTime) - toMinutes(startTime);
  return diff > 0 ? diff : diff + MINUTES_PER_DAY;
}

export function intervalsOverlap(a: Interval, b: Interval): boolean {
  return a.start < b.end && b.start < a.end;
}

export function intervalContains(outer: Interval, inner: Interval): boolean {
  return outer.start <= inner.start && inner.end <= outer.end;
}

const FAR_FUTURE = '9999-12-31';

export function dateRangesOverlap(
  aFrom: string,
  aTo: string | null | undefined,
  bFrom: string,
  bTo: string | null | undefined,
): boolean {
  // ISO dates compare correctly as strings
  return (aTo ?? FAR_FUTURE) >= bFrom && (bTo ?? FAR_FUTURE) >= aFrom;
}

/** Concrete intervals of a pattern that start between `from` and `to`. */
export function occurrences(
  pattern: TimePattern,
  from: string,
  to: string,
): Occurrence[] {
  if (!pattern.recurring) {
    const date = pattern.date;
    if (!date || date < from || date > to) return [];
    return [
      { date, ...shiftInterval(date, pattern.startTime, pattern.endTime) },
    ];
  }

  const first =
    pattern.effectiveFrom && pattern.effectiveFrom > from
      ? pattern.effectiveFrom
      : from;
  const last =
    pattern.effectiveTo && pattern.effectiveTo < to ? pattern.effectiveTo : to;

  const result: Occurrence[] = [];
  for (let date = first; date <= last; date = addDays(date, 1)) {
    if (dayOfWeek(date) === pattern.dayOfWeek) {
      result.push({
        date,
        ...shiftInterval(date, pattern.startTime, pattern.endTime),
      });
    }
  }
  return result;
}

/** Occurrences that touch `date` (including ones spilling over from the day before). */
export function occurrencesOn(
  pattern: TimePattern,
  date: string,
): Occurrence[] {
  const day = wholeDays(date);
  return occurrences(pattern, addDays(date, -1), date).filter((o) =>
    intervalsOverlap(o, day),
  );
}

function weeklyRange(pattern: TimePattern): [number, number] {
  const start =
    (pattern.dayOfWeek ?? 0) * MINUTES_PER_DAY + toMinutes(pattern.startTime);
  return [start, start + durationMinutes(pattern.startTime, pattern.endTime)];
}

const WEEK_SHIFTS = [-MINUTES_PER_WEEK, 0, MINUTES_PER_WEEK];

function materialisedOverlap(
  a: TimePattern,
  b: TimePattern,
  from: string,
  to: string,
): boolean {
  const aOcc = occurrences(a, from, to);
  const bOcc = occurrences(b, from, to);
  return aOcc.some((x) => bOcc.some((y) => intervalsOverlap(x, y)));
}

/** Whether two patterns ever occupy the same time. */
export function patternsOverlap(a: TimePattern, b: TimePattern): boolean {
  if (a.recurring && b.recurring) {
    const from =
      [a.effectiveFrom, b.effectiveFrom]
        .filter((d): d is string => !!d)
        .sort()
        .pop() ?? todayIso();
    const ends = [a.effectiveTo, b.effectiveTo].filter((d): d is string => !!d);
    const to = ends.length ? ends.sort()[0] : null;
    if (to !== null && to < from) return false;

    // Short shared window: check real dates (the weekday may never occur)
    if (to !== null && daysBetween(from, to) <= 14) {
      return materialisedOverlap(a, b, addDays(from, -1), addDays(to, 1));
    }

    const [as, ae] = weeklyRange(a);
    const [bs, be] = weeklyRange(b);
    return WEEK_SHIFTS.some((shift) => as < be + shift && bs + shift < ae);
  }

  const dates = [a, b]
    .filter((p) => !p.recurring && p.date)
    .map((p) => p.date!)
    .sort();
  return materialisedOverlap(
    a,
    b,
    addDays(dates[0], -1),
    addDays(dates[dates.length - 1], 1),
  );
}

/** Whether every occurrence of `inner` falls inside an occurrence of `outer`. */
export function patternContains(
  outer: TimePattern,
  inner: TimePattern,
): boolean {
  if (inner.recurring) {
    if (!outer.recurring) return false;
    const innerFrom = inner.effectiveFrom ?? todayIso();
    if (outer.effectiveFrom && innerFrom < outer.effectiveFrom) return false;
    if (
      outer.effectiveTo &&
      (!inner.effectiveTo || inner.effectiveTo > outer.effectiveTo)
    )
      return false;

    const [is, ie] = weeklyRange(inner);
    const [os, oe] = weeklyRange(outer);
    return WEEK_SHIFTS.some((shift) => os + shift <= is && ie <= oe + shift);
  }

  if (!inner.date) return false;
  const [target] = occurrences(inner, inner.date, inner.date);
  return occurrences(outer, addDays(inner.date, -1), inner.date).some((o) =>
    intervalContains(o, target),
  );
}

export function formatInterval({ start, end }: Interval): string {
  const fmt = (d: Date) => d.toISOString().slice(0, 16).replace('T', ' ');
  return `${fmt(start)} – ${fmt(end)}`;
}
