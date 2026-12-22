'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { serverCommands, serverDirectory } = require('./src/server-command');
const base = { resourcesPath: '/App Resources', dir: '/App Resources/server', env: {}, exists: () => false };
test('Windows installer uses bundled engine without Python on PATH', () => {
  const commands = serverCommands({ ...base, platform: 'win32', exists: () => true });
  assert.equal(commands.length, 1);
  assert.match(commands[0].binary, /backend.*codextown-server\.exe$/);
  assert.deepEqual(commands[0].args, ['--no-browser']);
});
test('Windows source launch supports Python launcher and paths containing spaces', () => {
  const commands = serverCommands({ ...base, platform: 'win32', env: { CODEXTOWN_PYTHON: 'C:\\My Python\\python.exe' } });
  assert.equal(commands[0].binary, 'C:\\My Python\\python.exe');
  assert.equal(commands[0].args[0], path.normalize('/App Resources/server/codextown.py'));
  assert.deepEqual(commands.at(-1).args, ['-3', path.normalize('/App Resources/server/codextown.py'), '--no-browser']);
});
test('Mac retains existing interpreter discovery', () => {
  const commands = serverCommands({ ...base, platform: 'darwin' });
  assert.equal(commands[0].binary, '/opt/homebrew/bin/python3');
  const binaries = commands.map(c => c.binary);
  for (const python of ['/Library/Frameworks/Python.framework/Versions/Current/bin/python3', '/opt/homebrew/opt/python@3.12/bin/python3.12']) {
    assert.ok(binaries.includes(python) && binaries.indexOf(python) < binaries.indexOf('/usr/bin/python3'));
  }
  assert.equal(commands.at(-1).binary, 'python3');
});

test('packaged server uses a real directory outside the Electron archive', () => {
  const appPath = path.join(base.resourcesPath, 'app.asar');
  const dir = serverDirectory(appPath, true);
  assert.equal(dir, path.normalize('/App Resources/app.asar.unpacked/server'));
  const [command] = serverCommands({ ...base, dir, platform: 'darwin' });
  assert.deepEqual(command.args, [path.join(dir, 'codextown.py'), '--no-browser']);
});

test('portable Windows ZIP uses embedded Python and its original server layout', () => {
  const dir = serverDirectory(path.join(base.resourcesPath, 'app'), true);
  const python = path.join(base.resourcesPath, 'python', 'python.exe');
  const commands = serverCommands({ ...base, dir, platform: 'win32', exists: file => file === python });
  assert.deepEqual(commands, [{ binary: python, args: [path.normalize('/App Resources/app/server/codextown.py'), '--no-browser'] }]);
});

test('development uses repository files even after packaging', () => {
  const repo = path.resolve('test repo');
  assert.equal(serverDirectory(path.join(repo, 'app'), false), repo);
});
