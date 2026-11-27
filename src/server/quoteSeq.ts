// Consecutive quote codes: COT-000001, COT-000002, … Old random codes are all >= COT-100000,
// so the sequence cannot collide with them before 99 999 quotes.
import fs from 'fs';
import path from 'path';

// Each number is claimed by exclusively creating an empty file ('wx'), so two Passenger
// processes can never hand out the same one.
// ponytail: one marker file per quote and a readdir per request; switch to a DB sequence past ~100k.
export function nextQuoteCode(dir: string): string {
  fs.mkdirSync(dir, { recursive: true });
  let n = fs.readdirSync(dir).reduce((max, f) => Math.max(max, Number(f) || 0), 0);
  for (;;) {
    try {
      fs.writeFileSync(path.join(dir, String(++n)), '', { flag: 'wx' });
      return 'COT-' + String(n).padStart(6, '0');
    } catch (e: any) {
      if (e.code !== 'EEXIST') throw e;
    }
  }
}
