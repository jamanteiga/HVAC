import { describe, it, expect } from 'vitest';
import { incumplimientos } from './incumplimientos';
import { newProject } from '../store';

describe('incumplimientos', () => {
  it('proyecto vacío: sin incumplimientos', () => { expect(incumplimientos(newProject())).toEqual([]); });
});
