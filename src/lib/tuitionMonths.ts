/** Months still inside the academic year, from `fromDate` onward. Nothing is written. */
export function remainingTuitionMonths(academicYear: string, fromDate: string): string[] {
  const fromYm = fromDate.slice(0, 7);
  const match = academicYear.match(/(\d{4})(?:\s*[-/]\s*(\d{2,4}))?/);
  const startYear = match ? Number(match[1]) : Number(fromYm.slice(0, 4));
  let endYear = startYear;
  if (match?.[2]) {
    const tail = match[2];
    endYear = tail.length === 2 ? Math.floor(startYear / 100) * 100 + Number(tail) : Number(tail);
    if (endYear < startYear) endYear += 100;
  }
  const months: string[] = [];
  for (let year = startYear; year <= endYear; year += 1) {
    for (let month = 1; month <= 12; month += 1) {
      const ym = `${year}-${String(month).padStart(2, '0')}`;
      if (ym >= fromYm) months.push(ym);
    }
  }
  return months;
}
