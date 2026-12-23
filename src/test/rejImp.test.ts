import { describe, it, expect } from 'vitest';
import { designacionRej, huecoRej, refuerzosAleta } from '../ui/m6_rejImp';
describe('rejillas de impulsión serie 20.1', () => {
  it('designación y hueco', () => { expect(designacionRej({ mat: '20', defl: 'D', aletas: 'H', comp: true, marco: 'Con MM', L: 500, H: 300 })).toBe('20-DHO Con MM 500x300'); expect(huecoRej(500, 300, false)).toEqual({ L: 495, H: 295 }); expect(huecoRej(500, 300, true)).toEqual({ L: 500, H: 300 }); });
  it('refuerzos de aleta (máx. 490 mm)', () => { expect(refuerzosAleta('H', 450, 300)).toBe(0); expect(refuerzosAleta('H', 500, 300)).toBe(1); expect(refuerzosAleta('H', 1000, 300)).toBe(2); expect(refuerzosAleta('V', 1000, 300)).toBe(0); });
});
