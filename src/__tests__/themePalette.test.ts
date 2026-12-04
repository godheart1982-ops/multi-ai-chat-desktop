import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');

const TOKENS = [
  '--surface-app',
  '--surface-panel',
  '--surface-raised',
  '--border-subtle',
  '--border-strong',
  '--text-primary',
  '--text-secondary',
  '--text-muted',
  '--accent',
  '--accent-border',
  '--accent-surface',
  '--accent-text',
  '--focus-ring',
  '--scrollbar-thumb',
];

describe('light and dark theme palette', () => {
  it('declares every token twice: once for light, once for dark', () => {
    for (const token of TOKENS) {
      expect(css.split(token).length - 1, token).toBeGreaterThanOrEqual(2);
    }
  });

  it('keeps every palette-driven surface out of the AI-Sister theme', () => {
    const paletteTokens = TOKENS.map((token) => `var(${token}`);
    const rules = css
      .split('}')
      .map((chunk) => chunk.split('{'))
      .filter((parts): parts is [string, string] => parts.length === 2);

    const paletteRules = rules.filter(([, body]) => paletteTokens.some((token) => body.includes(token)));
    expect(paletteRules.length).toBeGreaterThan(0);
    for (const [selector] of paletteRules) {
      expect(selector, selector).toContain(':not(.ai-sister)');
    }
  });
});
