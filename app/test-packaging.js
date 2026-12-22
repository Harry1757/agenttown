'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');
const test = require('node:test');

const builder = createRequire(require.resolve('app-builder-lib'));

test('installed Electron matches the pinned runtime and provides the Windows checksum', () => {
  const version = require('./package.json').devDependencies.electron;
  assert.equal(require('electron/package.json').version, version);
  assert.match(require('electron/checksums.json')[`electron-v${version}-win32-x64.zip`], /^[0-9a-f]{64}$/);
});

test('builder can read macOS metadata and round-trip an application archive', async t => {
  const plist = builder('plist');
  const asar = builder('@electron/asar');
  const tmp = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'agenttown-build-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const src = path.join(tmp, 'src');
  const dest = path.join(tmp, 'app.asar');
  const metadata = { CFBundleIdentifier: require('./package.json').build.appId };
  fs.mkdirSync(src);
  fs.writeFileSync(path.join(src, 'Info.plist'), plist.build(metadata));
  await asar.createPackage(src, dest);
  assert.deepEqual(plist.parse(asar.extractFile(dest, 'Info.plist').toString()), metadata);
});

test('Windows installer temporary directories are removed on process exit', () => {
  const script = "require('electron-winstaller/lib/temp-utils').createTempDir('agenttown-').then(dir => process.stdout.write(dir))";
  const dir = require('node:child_process').execFileSync(process.execPath, ['-e', script], { cwd: __dirname, encoding: 'utf8' });
  assert.match(path.basename(dir), /^agenttown-/);
  assert.equal(fs.existsSync(dir), false);
});
