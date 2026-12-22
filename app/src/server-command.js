'use strict';
const path = require('node:path');

// Python needs a physical working directory. The portable ZIP uses resources/app.
function serverDirectory(appPath, isPackaged) {
  if (!isPackaged) return path.resolve(appPath, '..');
  const root = appPath.endsWith('.asar') ? appPath + '.unpacked' : appPath;
  return path.join(root, 'server');
}

// Each candidate is an executable plus arguments, never a shell command.
function serverCommands({ platform, resourcesPath, dir, env, exists }) {
  const script = path.join(dir, 'codextown.py');
  const candidates = [];
  if (platform === 'win32') {
    const bundled = path.join(resourcesPath, 'backend', 'codextown-server.exe');
    if (exists(bundled)) return [{ binary: bundled, args: ['--no-browser'] }];
    const python = path.join(resourcesPath, 'python', 'python.exe');
    if (exists(python)) return [{ binary: python, args: [script, '--no-browser'] }];
  }
  if (env.CODEXTOWN_PYTHON) candidates.push({ binary: env.CODEXTOWN_PYTHON, args: [script, '--no-browser'] });
  const binaries = platform === 'win32' ? ['python', 'python3'] : [
    '/opt/homebrew/bin/python3', '/usr/local/bin/python3',
    '/Library/Frameworks/Python.framework/Versions/Current/bin/python3',
    '/opt/homebrew/opt/python@3.12/bin/python3.12', '/usr/bin/python3', 'python3',
  ];
  for (const binary of binaries) candidates.push({ binary, args: [script, '--no-browser'] });
  if (platform === 'win32') candidates.push({ binary: 'py', args: ['-3', script, '--no-browser'] });
  return candidates;
}
module.exports = { serverCommands, serverDirectory };
