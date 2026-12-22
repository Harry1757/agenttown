'use strict';
const { app, BrowserWindow, Tray, Menu, Notification, nativeImage, ipcMain, shell, dialog } = require('electron');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { serverCommands, serverDirectory } = require('./server-command');
const PORT = Number(process.env.CODEXTOWN_PORT || 8766);
const URL = `http://127.0.0.1:${PORT}`;
const ASSETS = path.join(__dirname, '..', 'assets');
let win, tray, server, quitting = false;
let notificationsEnabled = true;
// Preserve the existing Chromium profile, inventory and notification preferences.
app.setPath('userData', path.join(app.getPath('appData'), 'CodexTown'));
app.setName('AgentTown');
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', (_event, argv) => {
    if (argv.includes('--quit')) app.quit();
    else if (argv.includes('--test-notification')) notifyWaiting({ title: '소리 없는 배너 알림입니다.', kind: 'ask' });
    else show();
  });
  app.whenReady().then(start).catch(err => {
    dialog.showErrorBox('AgentTown 실행 실패', err.message);
    app.quit();
  });
}
function health() {
  return new Promise(resolve => {
    const req = http.get(`${URL}/health`, { timeout: 1000 }, res => {
      let body = ''; res.on('data', b => { body += b; });
      res.on('end', () => {
        try { resolve(JSON.parse(body).app === 'codextown'); } catch { resolve(false); }
      });
    });
    req.on('timeout', () => req.destroy());
    req.on('error', () => resolve(false));
  });
}
async function startServer() {
  if (await health()) return;
  const dir = serverDirectory(app.getAppPath(), app.isPackaged);
  const candidates = serverCommands({ platform: process.platform, resourcesPath: process.resourcesPath || '',
    dir, env: process.env, exists: fs.existsSync });
  let problem = '';
  for (const { binary, args } of candidates) {
    let failed = false;
    server = spawn(binary, args, {
      cwd: dir, env: { ...process.env, PYTHONUNBUFFERED: '1', PYTHONUTF8: '1', PYTHONDONTWRITEBYTECODE: '1' }, stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true,
    });
    const child = server;
    child.on('error', err => { failed = true; problem = err.message; });
    child.stderr.on('data', data => { problem = String(data).slice(-1500); });
    for (let i = 0; i < 80; i++) {
      await new Promise(r => setTimeout(r, 150));
      if (failed || child.exitCode !== null) break;
      if (await health()) {
        child.on('exit', () => {
          if (!quitting && server === child) dialog.showErrorBox('AgentTown 연결 종료', '세션 서버가 종료되었습니다. 앱을 다시 열어 주세요.');
        });
        return;
      }
    }
    child.kill();
  }
  const hint = process.platform === 'darwin' ? 'Python 3.9 이상이 필요합니다. python.org에서 Python 3.12를 설치한 뒤 다시 실행해 주세요.' : '';
  throw new Error(`Python 서버를 시작하지 못했습니다. ${hint}\n${problem}`);
}
function show() { if (win) { win.show(); win.focus(); } }
async function focusSession(sid) {
  if (typeof sid !== 'string' || !/^[a-f0-9-]{36}$/i.test(sid)) return { ok: false, reason: '작업 ID를 찾지 못했습니다' };
  try { await shell.openExternal(`codex://threads/${sid}`); return { ok: true }; }
  catch { return { ok: false, reason: 'Codex 앱을 열지 못했습니다' }; }
}
async function start() {
  if (process.platform === 'win32') app.setAppUserModelId('com.codextown.app');
  try { notificationsEnabled = JSON.parse(fs.readFileSync(path.join(app.getPath('userData'), 'preferences.json'), 'utf8')).notifications !== false; } catch {}
  await startServer();
  win = new BrowserWindow({ width: 1440, height: 920, minWidth: 380, minHeight: 460, title: 'AgentTown',
    backgroundColor: '#122623', icon: path.join(ASSETS, 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false },
  });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (event, url) => { if (url !== `${URL}/` && url !== `${URL}/?demo=1`) event.preventDefault(); });
  win.on('close', event => { if (!quitting) { event.preventDefault(); win.hide(); } });
  for (const event of ['hide', 'minimize']) win.on(event, () => win.webContents.send('town-visibility', false));
  for (const event of ['show', 'restore']) win.on(event, () => win.webContents.send('town-visibility', true));
  await win.loadURL(URL);
  let icon = nativeImage.createFromPath(path.join(ASSETS, 'icon.png')).resize({ width: 18, height: 18 });
  tray = new Tray(icon);
  tray.setToolTip('AgentTown');
  tray.on('click', show);
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'AgentTown 열기', click: show },
    { label: '알림 테스트', click: () => notifyWaiting({ title: '소리 없는 배너 알림입니다.', kind: 'ask' }) },
    { label: '항상 위에 표시', type: 'checkbox', click: item => win.setAlwaysOnTop(item.checked) },
    { type: 'separator' }, { label: '종료', click: () => app.quit() },
  ]));
}
ipcMain.handle('focus-session', (_event, { sid }) => focusSession(sid));
const recentNotifications = new Map();
function notifyWaiting({ title, label, sid, kind }) {
  if (!notificationsEnabled || !Notification.isSupported()) return;
  const now = Date.now();
  for (const [key, at] of recentNotifications) if (now - at > 5000) recentNotifications.delete(key);
  // A question event is followed by the same task entering the waiting state.
  const key = sid || title || label;
  if (recentNotifications.has(key)) return;
  recentNotifications.set(key, now);
  const notification = new Notification({
    title: kind === 'ask' ? 'AgentTown — 응답 요청' : 'AgentTown — 응답 완료',
    body: String(title || label || '작업을 확인해 주세요').slice(0, 180),
    silent: true,
  });
  notification.on('click', () => sid ? focusSession(sid) : show());
  notification.show();
}
ipcMain.handle('notifications:get', () => notificationsEnabled);
ipcMain.handle('notifications:set', (_event, enabled) => {
  const value = Boolean(enabled);
  const file = path.join(app.getPath('userData'), 'preferences.json');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify({ notifications: value }));
  notificationsEnabled = value;
  return notificationsEnabled;
});
ipcMain.handle('notifications:test', () => notifyWaiting({ title: '소리 없는 배너 알림입니다.', kind: 'ask' }));
ipcMain.handle('notify-waiting', (_event, message) => notifyWaiting(message));
ipcMain.on('waiting-count', (_event, count) => {
  if (tray) tray.setToolTip(`AgentTown — 응답 대기 ${Math.max(0, Number(count) || 0)}개`);
});
app.on('activate', show);
app.on('window-all-closed', () => {});
app.on('before-quit', () => { quitting = true; if (server) server.kill(); });
