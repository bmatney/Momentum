import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readVersion, bumpVersion, applyToXcode, xcodeMismatches, xcodeVersions, label } from '../scripts/version.mjs';

const pbxproj = readFileSync(new URL('../ios/App/App.xcodeproj/project.pbxproj', import.meta.url), 'utf8');

describe('app version', () => {
  it('keeps the Xcode project in sync with package.json', () => {
    const current = readVersion();
    assert.deepEqual(xcodeMismatches(pbxproj, current), [], 'Run `npm run version:sync` to fix.');
    const { marketing, build } = xcodeVersions(pbxproj);
    assert.ok(marketing.length >= 2 && build.length >= 2, 'expected Debug and Release settings');
  });

  it('always raises the build number when bumping', () => {
    const current = { version: '1.4.2', buildNumber: 7 };
    assert.deepEqual(bumpVersion(current), { version: '1.4.2', buildNumber: 8 });
    assert.deepEqual(bumpVersion(current, 'patch'), { version: '1.4.3', buildNumber: 8 });
    assert.deepEqual(bumpVersion(current, 'minor'), { version: '1.5.0', buildNumber: 8 });
    assert.deepEqual(bumpVersion(current, 'major'), { version: '2.0.0', buildNumber: 8 });
    assert.throws(() => bumpVersion(current, 'huge'), /Unknown part/);
  });

  it('rewrites every Xcode configuration and reports drift', () => {
    const next = { version: '9.8.7', buildNumber: 65 };
    const updated = applyToXcode(pbxproj, next);
    assert.deepEqual(xcodeMismatches(updated, next), []);
    assert.equal(updated.replace(/(MARKETING_VERSION|CURRENT_PROJECT_VERSION) = [^;]+;/g, ''),
      pbxproj.replace(/(MARKETING_VERSION|CURRENT_PROJECT_VERSION) = [^;]+;/g, ''), 'only version lines change');
    assert.ok(xcodeMismatches(pbxproj, next).some((p) => p.includes('expected 9.8.7')));
    assert.equal(label(next), '9.8.7 (65)');
  });
});
