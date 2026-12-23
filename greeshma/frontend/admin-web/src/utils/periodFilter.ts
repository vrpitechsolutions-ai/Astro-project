export const REPORT_PERIODS = ['Today', 'Last 7 days', 'This month', 'All time'] as const;

export type ReportPeriod = (typeof REPORT_PERIODS)[number];

export function dateOffset(days: number) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function filterRowsByPeriod<T extends { date: string }>(
  rows: T[],
  period: ReportPeriod,
): T[] {
  const today = dateOffset(0);
  if (period === 'Today') return rows.filter((row) => row.date === today);
  if (period === 'Last 7 days') {
    const earliest = dateOffset(6);
    return rows.filter((row) => row.date >= earliest && row.date <= today);
  }
  if (period === 'This month') {
    const monthStart = `${today.slice(0, 7)}-01`;
    return rows.filter((row) => row.date >= monthStart && row.date <= today);
  }
  return rows;
}
