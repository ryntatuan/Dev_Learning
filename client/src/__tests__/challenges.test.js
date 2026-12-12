import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { ASSERTION_HELPER_SOURCE } from '../engines/testRunner.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CHALLENGES_PATH = path.resolve(__dirname, '../../public/courses/js-30-days/challenges.json');
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;

describe('js-30-days auto-graded challenges', () => {
  const challenges = JSON.parse(fs.readFileSync(CHALLENGES_PATH, 'utf8'));

  it('contains 35 reference solutions whose test assertions all pass', async () => {
    expect(challenges).toHaveLength(35);

    let totalTests = 0;
    for (const ch of challenges) {
      const checksCode = ch.tests
        .map((t) => {
          const lit = JSON.stringify(t.name);
          return `try { await (async () => { ${t.check} })(); __results.push({ name: ${lit}, passed: true }); } catch (e) { __results.push({ name: ${lit}, passed: false, message: e.message }); }`;
        })
        .join('\n');

      const fn = new AsyncFunction(`
        ${ASSERTION_HELPER_SOURCE}
        const __logs = [];
        const console = {
          log: (...a) => __logs.push(a.join(' ')),
          warn: (...a) => __logs.push(a.join(' ')),
          error: (...a) => __logs.push(a.join(' ')),
        };
        const __getConsoleLogs = () => __logs;
        const __results = [];
        ${ch.solution}
        ;
        ${checksCode}
        return __results;
      `);

      const results = await fn();
      expect(results.length).toBeGreaterThan(0);
      for (const r of results) {
        totalTests++;
        expect(r.passed, `${ch.id} (${r.name}): ${r.message || ''}`).toBe(true);
      }
    }

    expect(totalTests).toBe(79);
  });
});
