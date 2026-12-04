/**
 * NOT RUN by the app or by deploy.
 *
 * Old students and admissions stored a section (Rawdah, Nabat, …).
 * Shift (day / morning) cannot be guessed from that section.
 * This script only fills shift when a CSV says so, and it never deletes section.
 *
 * Usage (dry-run is the default):
 *   node scripts/migrate-section-to-shift.mjs --csv students.csv
 *   node scripts/migrate-section-to-shift.mjs --csv students.csv --write
 *
 * CSV columns: studentId,shift   shift is "day" or "morning".
 * Requires GOOGLE_APPLICATION_CREDENTIALS and a Firebase project. Do not run it
 * until the Principal has checked the CSV.
 */
import { readFileSync } from 'node:fs';

const args = process.argv.slice(2);
const csvFlag = args.indexOf('--csv');
const write = args.includes('--write');
if (csvFlag < 0 || !args[csvFlag + 1]) {
  console.log('Dry information only. Pass --csv <file> to preview a mapping. Add --write to apply it.');
  console.log('Section is kept. Rows without a shift are skipped.');
  process.exit(0);
}

const rows = readFileSync(args[csvFlag + 1], 'utf8')
  .split(/\r?\n/)
  .slice(1)
  .map((line) => line.split(',').map((cell) => cell.trim()))
  .filter((cells) => cells[0]);

const bad = rows.filter((cells) => cells[1] !== 'day' && cells[1] !== 'morning');
console.log(`${rows.length} mapping rows, ${bad.length} invalid shift values.`);
if (bad.length) {
  console.log(bad.slice(0, 20).map((cells) => cells.join(',')).join('\n'));
  process.exit(1);
}
if (!write) {
  console.log('Preview only. Re-run with --write after the Principal confirms. Existing section values stay.');
  process.exit(0);
}

console.log('Write mode is intentionally not implemented in this checkout.');
console.log('Apply the CSV from a trusted machine with the Firebase Admin SDK, setting shift and leaving section unchanged.');
process.exit(0);
