import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

// The app supports WebViews as old as Android WebView 91 / iOS Safari 15.0. Dynamic viewport
// units (dvh, svh, lvh…) arrived in Chrome 108 and Safari 15.4; older engines drop the whole
// declaration, which once shrank the life totals to body-text size. Every such declaration
// must be preceded, in the same rule, by the same property using a supported unit.
const NEW_VIEWPORT_UNIT = /\b\d+(?:\.\d+)?(?:d|s|l)v(?:h|w|i|b|min|max)\b/;

export function missingViewportFallbacks(css) {
  const problems = [];
  for (const [, body] of css.matchAll(/\{([^{}]*)\}/g)) {
    const declarations = body.split(';').map(d => d.trim()).filter(Boolean)
      .map(d => { const i = d.indexOf(':'); return [d.slice(0, i).trim(), d.slice(i + 1).trim()]; });
    declarations.forEach(([property, value], index) => {
      if (!NEW_VIEWPORT_UNIT.test(value)) return;
      const previous = declarations[index - 1];
      if (!previous || previous[0] !== property || NEW_VIEWPORT_UNIT.test(previous[1])) {
        problems.push(`${property}: ${value}`);
      }
    });
  }
  return problems;
}

describe('CSS for older WebViews', () => {
  it('gives every dynamic viewport unit a fallback declaration', () => {
    const dir = new URL('../src/', import.meta.url);
    for (const file of readdirSync(dir).filter(f => f.endsWith('.css'))) {
      assert.deepEqual(missingViewportFallbacks(readFileSync(new URL(file, dir), 'utf8')), [], `${file} needs vh fallbacks`);
    }
  });

  it('detects a missing fallback', () => {
    assert.deepEqual(missingViewportFallbacks('.a { min-height: 100dvh; }'), ['min-height: 100dvh']);
    assert.deepEqual(missingViewportFallbacks('.a { min-height: 100vh; min-height: 100dvh; }'), []);
    assert.deepEqual(missingViewportFallbacks('.a { height: 100vh; min-height: 100dvh; }'), ['min-height: 100dvh']);
    assert.deepEqual(missingViewportFallbacks('.a { font-size: clamp(1px, 2svh, 3px); }'), ['font-size: clamp(1px, 2svh, 3px)']);
  });
});
