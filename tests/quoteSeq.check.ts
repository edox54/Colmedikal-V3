// Runnable check: `npx tsx tests/quoteSeq.check.ts` — quote codes are consecutive and never repeat.
import assert from 'assert';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { nextQuoteCode } from '../src/server/quoteSeq';

const dir = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'seq-')), 'quote-seq');
assert.equal(nextQuoteCode(dir), 'COT-000001');
assert.equal(nextQuoteCode(dir), 'COT-000002');
fs.writeFileSync(path.join(dir, '10'), '');
assert.equal(nextQuoteCode(dir), 'COT-000011', 'continues from the highest');
console.log('quoteSeq.check OK');
