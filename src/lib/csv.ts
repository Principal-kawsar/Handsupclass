import type { ClassRoster, Quiz, RecordedResponse } from '../types';

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportQuizReportCsv(
  quiz: Quiz,
  roster: ClassRoster,
  quizResponses: Record<string, Record<number, RecordedResponse>>
): void {
  const header: string[] = [
    'Card Number',
    'Student Name',
    'Questions Answered',
    'Correct Count',
    'Accuracy (%)',
    ...quiz.questions.map((q, idx) => `Q${idx + 1} (${q.correctAnswer})`),
  ];

  const rows: string[][] = [header];

  const studentsSorted = [...roster.students].sort((a, b) => a.cardNumber - b.cardNumber);

  // Include any unscanned roster students AND any scanned card numbers not on the roster
  const cardNumbersSeen = new Set<number>(studentsSorted.map((s) => s.cardNumber));
  Object.values(quizResponses).forEach((qMap) => {
    Object.keys(qMap).forEach((k) => cardNumbersSeen.add(Number(k)));
  });
  const allCards = Array.from(cardNumbersSeen).sort((a, b) => a - b);

  for (const cardNumber of allCards) {
    const student = studentsSorted.find((s) => s.cardNumber === cardNumber);
    const name = student ? student.name : `Unassigned Card #${cardNumber}`;

    let answered = 0;
    let correct = 0;
    const perQuestionCells = quiz.questions.map((q) => {
      const rec = quizResponses[q.id]?.[cardNumber];
      if (!rec) return '';
      answered++;
      if (rec.answer === q.correctAnswer) correct++;
      return rec.answer;
    });

    const accuracy = answered > 0 ? Math.round((correct / answered) * 100) : 0;

    rows.push([
      `#${String(cardNumber).padStart(2, '0')}`,
      name,
      String(answered),
      String(correct),
      answered > 0 ? `${accuracy}` : '',
      ...perQuestionCells,
    ]);
  }

  // Summary row: class correct rate per question
  const summaryRow: string[] = [
    'Summary',
    quiz.classTag ? `Class Correct (%) — ${quiz.classTag}` : 'Class Correct (%)',
    '',
    '',
    '',
  ];
  let totalCorrectAll = 0;
  let totalAnsweredAll = 0;

  quiz.questions.forEach((q) => {
    const qMap = quizResponses[q.id] ?? {};
    const entries = Object.values(qMap);
    const qCorrect = entries.filter((e) => e.answer === q.correctAnswer).length;
    totalAnsweredAll += entries.length;
    totalCorrectAll += qCorrect;
    summaryRow.push(entries.length > 0 ? `${Math.round((qCorrect / entries.length) * 100)}%` : '');
  });

  summaryRow[4] = totalAnsweredAll > 0 ? `${Math.round((totalCorrectAll / totalAnsweredAll) * 100)}%` : '';
  rows.push([]);
  rows.push(summaryRow);

  const csvContent = rows.map((r) => r.map(escapeCsvCell).join(',')).join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const slug = `${quiz.title}-${quiz.classTag ? `${quiz.classTag}-` : ''}${roster.name}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);

  const link = document.createElement('a');
  link.href = url;
  link.download = `cardpulse-report-${slug || 'quiz'}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export interface ParsedRosterEntry {
  cardNumber?: number;
  name: string;
}

/**
 * Parses a student roster CSV file.
 * Supports:
 *  - Single column: Student Name
 *  - Two columns: Card Number, Student Name  (or Student Name, Card Number)
 *  - Optional header row (automatically skipped)
 */
export function parseRosterCsv(text: string): ParsedRosterEntry[] {
  const lines = text
    .replace(/^\uFEFF/, '') // Strip UTF-8 BOM
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) return [];

  const entries: ParsedRosterEntry[] = [];

  for (let i = 0; i < lines.length; i++) {
    const cells = parseCsvLine(lines[i]).filter((c) => c.length > 0);
    if (cells.length === 0) continue;

    // Skip obvious header rows on first line
    if (i === 0) {
      const joined = cells.join(' ').toLowerCase();
      if (
        (joined.includes('name') || joined.includes('student')) &&
        (joined.includes('card') || joined.includes('number') || joined.includes('id') || cells.length === 1)
      ) {
        continue;
      }
    }

    if (cells.length === 1) {
      entries.push({ name: cells[0] });
    } else {
      const c0Num = Number(cells[0].replace(/^#/, ''));
      const c1Num = Number(cells[1].replace(/^#/, ''));
      if (Number.isInteger(c0Num) && c0Num >= 1 && c0Num <= 40 && cells[1]) {
        entries.push({ cardNumber: c0Num, name: cells[1] });
      } else if (Number.isInteger(c1Num) && c1Num >= 1 && c1Num <= 40 && cells[0]) {
        entries.push({ cardNumber: c1Num, name: cells[0] });
      } else {
        // Fallback: treat first cell as name
        entries.push({ name: cells[0] });
      }
    }
  }

  return entries;
}

export function exportRosterCsv(roster: ClassRoster): void {
  const header = ['Card Number', 'Student Name'];
  const rows: string[][] = [header];
  const sorted = [...roster.students].sort((a, b) => a.cardNumber - b.cardNumber);
  for (const stu of sorted) {
    rows.push([String(stu.cardNumber), stu.name]);
  }
  const csvContent = rows.map((r) => r.map(escapeCsvCell).join(',')).join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const slug = roster.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 50);

  const link = document.createElement('a');
  link.href = url;
  link.download = `cardpulse-roster-${slug || 'class'}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

