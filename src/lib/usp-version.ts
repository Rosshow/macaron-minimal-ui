/** USP 版本号：年.月.周，三位均从 0 开始。基准年 2024 → 第一位 0。 */
export const USP_BASE_YEAR = 2024;

export function versionForDate(d: Date): string {
  const major = d.getFullYear() - USP_BASE_YEAR;
  const minor = d.getMonth();
  const patch = Math.floor((d.getDate() - 1) / 7);
  return `${major}.${minor}.${patch}`;
}

export type UspVersionOption = { version: string; status: "历史" | "当前" | "计划中" };

/** 从基准年起到「今天 + 1 个月」的所有版本，最新在前。 */
export function listVersions(today: Date): UspVersionOption[] {
  const current = versionForDate(today);
  const end = new Date(today);
  end.setMonth(end.getMonth() + 1);
  const seen = new Set<string>();
  const out: UspVersionOption[] = [];
  let past = true;
  for (let d = new Date(USP_BASE_YEAR, 0, 1); d <= end; d.setDate(d.getDate() + 1)) {
    const v = versionForDate(d);
    if (seen.has(v)) continue;
    seen.add(v);
    if (v === current) past = false;
    out.push({ version: v, status: v === current ? "当前" : past ? "历史" : "计划中" });
  }
  return out.reverse();
}
