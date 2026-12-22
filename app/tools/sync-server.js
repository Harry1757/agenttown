'use strict';

// 빌드할 서버와 화면 파일을 app/server에 모은다. Python이 직접 읽을 수 있도록
// 패키지에서는 app.asar.unpacked/server에 담고, 개발 중에는 저장소 루트를 사용한다.

const fs = require('node:fs');
const path = require('node:path');

const APP = path.resolve(__dirname, '..');
const REPO = path.resolve(APP, '..');
const OUT = path.join(APP, 'server');

const FILES = ['agenttown.py', 'codextown.py', 'claudetown.py', 'town.html', 'town-ui.js', 'town-adventure.js', 'town-chronicle.js', 'town-events.js', 'town-journal-ui.js', 'town-journal.css', 'town-ui.css', 'tiles.html'];
const DIRS = ['assets'];

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

for (const f of FILES) {
  const src = path.join(REPO, f);
  if (!fs.existsSync(src)) throw new Error(`없는 파일: ${src}`);
  fs.copyFileSync(src, path.join(OUT, f));
}
for (const d of DIRS) {
  const src = path.join(REPO, d);
  if (!fs.existsSync(src)) throw new Error(`없는 폴더: ${src}`);
  fs.cpSync(src, path.join(OUT, d), { recursive: true });
}

const n = fs.readdirSync(OUT).length;
console.log(`app/server 로 복사 완료 (${n}개 항목)`);
