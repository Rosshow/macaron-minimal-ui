/** 业务周期按北京时间划分（固定 UTC+8），范围左闭右开。 */
const OFFSET = 8 * 3600_000;
export const DAY = 24 * 3600_000;

export type Period = "week" | "month" | "year";

export const startOfDay = (ms: number) => Math.floor((ms + OFFSET) / DAY) * DAY - OFFSET;

export function periodRange(period: Period, now: number): { start: number; end: number } {
  const local = new Date(now + OFFSET);
  const year = local.getUTCFullYear();
  const month = local.getUTCMonth();
  if (period === "year") return { start: Date.UTC(year, 0, 1) - OFFSET, end: Date.UTC(year + 1, 0, 1) - OFFSET };
  if (period === "month") return { start: Date.UTC(year, month, 1) - OFFSET, end: Date.UTC(year, month + 1, 1) - OFFSET };
  const start = startOfDay(now) - ((local.getUTCDay() + 6) % 7) * DAY;
  return { start, end: start + 7 * DAY };
}

/** 北京时间某天零点；日期无效时返回 null。 */
export function dateStart(date: string): number | null {
  const ms = Date.parse(`${date}T00:00:00+08:00`);
  return Number.isNaN(ms) ? null : ms;
}

export const toDate = (ms: number) => new Date(ms + OFFSET).toISOString().slice(0, 10);

/** 北京时间「YYYY/MM/DD HH:mm」 */
export const formatTime = (ms: number) =>
  new Date(ms + OFFSET).toISOString().slice(0, 16).replace("T", " ").replace(/-/g, "/");
