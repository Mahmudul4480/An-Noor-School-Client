/** Bangladesh school GPA bands, applied to the percentage of full marks. */
export interface GradeBand {
  grade: string;
  point: number;
}

export function percentScore(score: number, fullMarks: number): number {
  if (!Number.isFinite(score) || !Number.isFinite(fullMarks) || fullMarks <= 0) return 0;
  return (score / fullMarks) * 100;
}

export function gradeForPercent(percent: number): GradeBand {
  if (percent >= 80) return { grade: 'A+', point: 5 };
  if (percent >= 70) return { grade: 'A', point: 4 };
  if (percent >= 60) return { grade: 'A-', point: 3.5 };
  if (percent >= 50) return { grade: 'B', point: 3 };
  if (percent >= 40) return { grade: 'C', point: 2 };
  if (percent >= 33) return { grade: 'D', point: 1 };
  return { grade: 'F', point: 0 };
}

/** A mark below the subject's pass mark is F, even if the percentage band is higher. */
export function gradeForMark(score: number, fullMarks: number, passMarks: number): GradeBand {
  if (!Number.isFinite(score) || score < 0 || score < passMarks) return { grade: 'F', point: 0 };
  return gradeForPercent(percentScore(score, fullMarks));
}

export function gradeFromGpa(gpa: number): string {
  if (gpa >= 5) return 'A+';
  if (gpa >= 4) return 'A';
  if (gpa >= 3.5) return 'A-';
  if (gpa >= 3) return 'B';
  if (gpa >= 2) return 'C';
  if (gpa >= 1) return 'D';
  return 'F';
}

export interface SubjectGrade {
  subject: string;
  score: number;
  fullMarks: number;
  passMarks: number;
  grade: string;
  point: number;
}

export interface OverallGrade {
  total: number;
  fullTotal: number;
  gpa: number;
  grade: string;
  failed: boolean;
}

export function overallFromSubjects(rows: SubjectGrade[]): OverallGrade {
  const total = rows.reduce((sum, row) => sum + (Number(row.score) || 0), 0);
  const fullTotal = rows.reduce((sum, row) => sum + (Number(row.fullMarks) || 0), 0);
  const failed = rows.length === 0 || rows.some((row) => row.grade === 'F' || row.point === 0);
  if (failed) return { total, fullTotal, gpa: 0, grade: 'F', failed: true };
  const gpa = Math.round((rows.reduce((sum, row) => sum + row.point, 0) / rows.length) * 100) / 100;
  return { total, fullTotal, gpa, grade: gradeFromGpa(gpa), failed: false };
}

export interface MeritRow {
  studentId: string;
  gpa: number;
  total: number;
  failed: boolean;
}

/** Competition ranking: ties share a place, and the next place skips. Failures rank after passes. */
export function compileClassResults(input: {
  students: { studentId: string; name: string }[];
  subjects: { name: string; fullMarks: number; passMarks: number }[];
  marks: { studentId: string; subject: string; score: number }[];
}): { ok: true; rows: { studentId: string; name: string; subjects: SubjectGrade[]; overall: OverallGrade; position: number }[] } | { ok: false; missing: number } {
  let missing = 0;
  const graded = input.students.map((student) => {
    const subjects = input.subjects.map((subject) => {
      const mark = input.marks.find((item) => item.studentId === student.studentId && item.subject === subject.name);
      if (!mark || !Number.isFinite(mark.score)) {
        missing += 1;
        return null;
      }
      const band = gradeForMark(mark.score, subject.fullMarks, subject.passMarks);
      const row: SubjectGrade = {
        subject: subject.name,
        score: mark.score,
        fullMarks: subject.fullMarks,
        passMarks: subject.passMarks,
        grade: band.grade,
        point: band.point,
      };
      return row;
    });
    return { student, subjects };
  });
  if (missing > 0) return { ok: false, missing };
  const withOverall = graded.map((row) => ({
    studentId: row.student.studentId,
    name: row.student.name,
    subjects: row.subjects.filter((item): item is SubjectGrade => item !== null),
    overall: overallFromSubjects(row.subjects.filter((item): item is SubjectGrade => item !== null)),
  }));
  const positions = meritPositions(withOverall.map((row) => ({
    studentId: row.studentId,
    gpa: row.overall.gpa,
    total: row.overall.total,
    failed: row.overall.failed,
  })));
  return { ok: true, rows: withOverall.map((row) => ({ ...row, position: positions[row.studentId] ?? 0 })) };
}

export function meritPositions(rows: MeritRow[]): Record<string, number> {
  const ordered = [...rows].sort((a, b) => {
    if (a.failed !== b.failed) return a.failed ? 1 : -1;
    if (b.gpa !== a.gpa) return b.gpa - a.gpa;
    return b.total - a.total;
  });
  const positions: Record<string, number> = {};
  let lastKey = '';
  let lastPos = 0;
  ordered.forEach((row, index) => {
    const key = `${row.failed ? 1 : 0}|${row.gpa}|${row.total}`;
    const position = key === lastKey ? lastPos : index + 1;
    positions[row.studentId] = position;
    lastKey = key;
    lastPos = position;
  });
  return positions;
}
