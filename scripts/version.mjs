// Single source of truth for the app version: package.json
//   "version"     → marketing version (iOS MARKETING_VERSION, Android versionName)
//   "buildNumber" → build number shared by both stores
//                   (iOS CURRENT_PROJECT_VERSION, Android versionCode)
//
// Android reads package.json directly in android/app/build.gradle.
// iOS cannot, so this script writes the values into the Xcode project, and
// tests/version.test.js fails if the two ever differ.
//
// Usage:
//   node scripts/version.mjs                 show the current version
//   node scripts/version.mjs sync            write package.json values into the Xcode project
//   node scripts/version.mjs check           exit 1 if the Xcode project is out of sync
//   node scripts/version.mjs bump [part]     part = build (default) | patch | minor | major
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const files = {
  pkg: new URL('package.json', root),
  lock: new URL('package-lock.json', root),
  pbxproj: new URL('ios/App/App.xcodeproj/project.pbxproj', root),
};

export const label = ({ version, buildNumber }) => `${version} (${buildNumber})`;

export function readVersion() {
  const { version, buildNumber } = JSON.parse(readFileSync(files.pkg, 'utf8'));
  if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error(`package.json version must be MAJOR.MINOR.PATCH, got "${version}"`);
  if (!Number.isInteger(buildNumber) || buildNumber < 1) throw new Error(`package.json buildNumber must be a positive integer, got ${buildNumber}`);
  return { version, buildNumber };
}

export function bumpVersion({ version, buildNumber }, part = 'build') {
  const [major, minor, patch] = version.split('.').map(Number);
  const next = {
    build: version,
    patch: `${major}.${minor}.${patch + 1}`,
    minor: `${major}.${minor + 1}.0`,
    major: `${major + 1}.0.0`,
  }[part];
  if (!next) throw new Error(`Unknown part "${part}". Use build, patch, minor or major.`);
  // The build number always goes up: Google Play never accepts a version code twice.
  return { version: next, buildNumber: buildNumber + 1 };
}

export function xcodeVersions(pbxproj) {
  const all = (key) => [...pbxproj.matchAll(new RegExp(`${key} = ([^;]+);`, 'g'))].map((m) => m[1]);
  return { marketing: all('MARKETING_VERSION'), build: all('CURRENT_PROJECT_VERSION') };
}

export function applyToXcode(pbxproj, { version, buildNumber }) {
  return pbxproj
    .replace(/MARKETING_VERSION = [^;]+;/g, `MARKETING_VERSION = ${version};`)
    .replace(/CURRENT_PROJECT_VERSION = [^;]+;/g, `CURRENT_PROJECT_VERSION = ${buildNumber};`);
}

export function xcodeMismatches(pbxproj, { version, buildNumber }) {
  const { marketing, build } = xcodeVersions(pbxproj);
  const problems = [];
  if (!marketing.length || !build.length) problems.push('Xcode project has no MARKETING_VERSION / CURRENT_PROJECT_VERSION settings');
  for (const value of marketing) if (value !== version) problems.push(`MARKETING_VERSION is ${value}, expected ${version}`);
  for (const value of build) if (value !== String(buildNumber)) problems.push(`CURRENT_PROJECT_VERSION is ${value}, expected ${buildNumber}`);
  return problems;
}

function writeJson(url, update) {
  const data = JSON.parse(readFileSync(url, 'utf8'));
  update(data);
  writeFileSync(url, JSON.stringify(data, null, 2) + '\n');
}

function sync(current) {
  const before = readFileSync(files.pbxproj, 'utf8');
  const after = applyToXcode(before, current);
  if (after !== before) writeFileSync(files.pbxproj, after);
  return after !== before;
}

function main([command = 'show', part]) {
  const current = readVersion();
  switch (command) {
    case 'show':
      console.log(`Momentum ${label(current)}`);
      break;
    case 'sync':
      console.log(sync(current) ? `Xcode project updated to ${label(current)}.` : `Xcode project already at ${label(current)}.`);
      break;
    case 'check': {
      const problems = xcodeMismatches(readFileSync(files.pbxproj, 'utf8'), current);
      if (problems.length) {
        console.error(`Version out of sync with package.json (${label(current)}):\n- ${problems.join('\n- ')}\nRun: npm run version:sync`);
        process.exitCode = 1;
      } else {
        console.log(`Versions in sync: ${label(current)}`);
      }
      break;
    }
    case 'bump': {
      const next = bumpVersion(current, part);
      writeJson(files.pkg, (pkg) => { pkg.version = next.version; pkg.buildNumber = next.buildNumber; });
      writeJson(files.lock, (lock) => { lock.version = next.version; lock.packages[''].version = next.version; });
      sync(next);
      console.log(`Bumped ${label(current)} → ${label(next)} (package.json, package-lock.json, Xcode project; Android reads package.json).`);
      console.log('Confirm the new build number is unused on both stores, then update confirmedStoreVersion in release.config.json.');
      break;
    }
    default:
      throw new Error(`Unknown command "${command}". Use show, sync, check or bump.`);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
