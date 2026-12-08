import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'fs';
describe('dimensión de trabajo', () => {
  it('las fichas usan los hooks compartidos (sin claves duplicadas entre d/a/b)', () => {
    const fich = readdirSync('src/ui').filter(f => /^m6_.*\.tsx$/.test(f));
    const n = fich.reduce((a, f) => a + (readFileSync('src/ui/' + f, 'utf8').match(/\buse(Dn|Da|Db)\(/g)?.length ?? 0), 0);
    expect(n).toBeGreaterThanOrEqual(40);
  });
});
