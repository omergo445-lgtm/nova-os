import { describe, it, expect } from 'vitest';
import {
  evaluateQuickExpression,
  buildAppSearchCatalog,
  filterCommandCatalog,
} from '../core/os/commandEngine';

describe('Nova Command Evaluator & Fuzzy Search', () => {
  it('evaluates arithmetic expressions safely with precedence and parentheses', () => {
    expect(evaluateQuickExpression('(12 + 8) * 4')?.formatted).toBe('80');
    expect(evaluateQuickExpression('2 ^ 10')?.formatted).toBe('1,024');
  });

  it('converts temperature, distance, and CSS units', () => {
    expect(evaluateQuickExpression('32f to c')?.formatted).toBe('0 C');
    expect(evaluateQuickExpression('32px to rem')?.formatted).toBe('2 REM');
    expect(evaluateQuickExpression('2 gb to mb')?.formatted).toBe('2048 MB');
  });

  it('ranks matching apps by title and keywords', () => {
    const catalog = buildAppSearchCatalog();
    const termHits = filterCommandCatalog('zsh', catalog);
    expect(termHits[0]?.appId).toBe('terminal');
  });
});
