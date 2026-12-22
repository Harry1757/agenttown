# 설치 · 실행 · 데이터 안내

[← AgentTown 소개로 돌아가기](../README.md)

아래 명령은 별도 안내가 없으면 저장소 루트에서 실행합니다.

AgentTown은 도트 마을에서 **Codex 데스크톱·명령줄 세션과 계정 사용량**을 표시하는 로컬 앱입니다.

## 지원 범위

- 기본 데스크톱 앱: Codex 데스크톱·CLI의 로컬 세션.
- Claude Code: 별도 모드로 로컬 세션 읽기. `python3 agenttown.py --provider claude`로 실행합니다.
- 두 제공자의 기록을 한 목록으로 합치는 기능은 아직 없습니다.
- ChatGPT·Claude 웹 대화, Gemini 등 다른 서비스는 지원하지 않습니다.
- 현재 데스크톱 앱의 계정 한도 조회와 작업 바로 열기는 Codex용입니다.

## 실행

Apple Silicon Mac에서는 [Mac 설치 안내](INSTALL-macOS.md)에 따라 Python 3.9 이상을 준비한 뒤 [정식 릴리스 ZIP](https://github.com/Harry1757/agenttown/releases/tag/v1.0.1)을 풀고 `AgentTown.app`을 여세요. macOS 12 이상이 필요합니다. 소스에서 직접 빌드한 앱에는 배포용 서명과 공증이 자동으로 적용되지 않습니다.
창을 닫으면 메뉴 막대에 남습니다. 메뉴의 **종료**로 앱과 앱이 시작한 서버를 종료합니다.

[Windows x64 설치 방법](#windows-x64-설치)도 아래에서 확인할 수 있습니다.

브라우저에서 실행하려면 다음 명령을 사용하세요.

```sh
./launch.sh
```

접속 주소: `http://127.0.0.1:8766`. Claude Code 모드의 기본 포트 8765와 다릅니다.

개발과 macOS 빌드에는 Node.js 22.12 이상과 Python 3.12를 사용합니다. 데모만 보려면 Python 3.12로 `python3.12 agenttown.py --demo`를 실행하세요.

```sh
cd app
npm ci
npm ls --all
npm audit
npm audit --omit=dev
node --test test-server-command.js test-notifications.js test-packaging.js
npm start
# 앱을 완전히 종료한 뒤 앱 번들과 디스크 이미지 생성
npm run dist:mac
npm run dist:mac-dmg
```

Electron은 앱에 포함되지만 npm에서는 개발 의존성으로 분류됩니다. 전체 검사로 Electron과 패키징 도구까지 확인하고, `--omit=dev` 결과는 실행용 의존성만 따로 비교합니다.

`app/package.json`의 `overrides`는 빌드 도구가 요청하는 하위 패키지 중 취약하거나 지원이 끝난 버전을 교체합니다. 빌드 도구를 업데이트할 때는 잠금 파일과 함께 검토하고 위 검사 및 플랫폼별 빌드를 다시 실행하세요. `allowScripts`에는 Windows 설치 도구가 7-Zip 파일을 선택할 때 실행하는 스크립트만 허용했습니다. 대상은 `electron-winstaller` 5.4.0입니다.

개발 실행은 저장소 루트의 서버를 사용합니다. macOS 앱과 Windows 설치판은 Electron 코드와 아이콘을 `app.asar`에 묶고, Python이 직접 읽는 파일은 `app.asar.unpacked/server`에 둡니다. Windows 설치판은 `resources/backend`의 실행 파일을 먼저 사용합니다. 별도로 만드는 Windows ZIP은 기존 `resources/app/server`와 `resources/python` 경로를 사용합니다.

## 표시하는 정보

- Codex 작업별 캐릭터, 프로젝트·작업 제목·사용 모델, 작업 중/응답 대기/완료
- 도구 사용에 따른 방 이동: 문이 열리면 복도를 따라 걷고 목적지 문으로 입장. 이동 중에는 배치를 유지하며, 새 목적지는 현재 이동을 마친 뒤 반영합니다. 동작 줄이기에서는 이동 연출을 생략합니다.
- 확대·축소·배회·제스처
- 작업별 누적 토큰과 한국 시간 자정 기준 오늘 토큰. 캐시 입력 포함 입력·출력 합계입니다. 추론 토큰은 출력에 포함되므로 별도로 더하지 않습니다.
- 계정에서 실제로 제공하는 기간별 사용량과 초기화 시각. 기본 Codex와 Spark 등 별도 한도를 모두 표시합니다. 값이 없는 한도를 0%로 만들지 않습니다.
- 사용자 질문이 생기면 **응답 요청**, 답변이 끝나면 **응답 완료** 무음 배너 알림을 보냅니다. 소리는 재생하지 않습니다. 창을 닫아 메뉴 막대에 숨긴 동안에도 동작합니다. 같은 요청은 중복 알림하지 않으며 메뉴에서 **알림 테스트**를 실행할 수 있습니다. macOS 알림 및 집중 모드 설정이 실제 배너 표시에 적용됩니다. 캐릭터를 더블클릭하거나 알림을 누르면 해당 Codex 작업을 엽니다(데스크톱 앱).
- `apply_patch`로 같은 파일을 수정하는 작업 간 충돌 표시. 셸·임의 스크립트를 통한 수정까지 추적하지는 않습니다.

## 작업실 업그레이드

- 숲색 도트 오피스, 화분과 산책로, 인원이 많은 방의 정돈된 배치
- 작업 제목·프로젝트·모델 검색, 상태/프로젝트 필터, 즐겨찾기
- ‘내 응답’에서 실제 질문 요청만 모아 보기. 병행 작업 중에도 요청 표시 유지
- 작업을 클릭하면 모델·최근 도구·토큰 표시. ‘지도에서 찾기’와 ‘Codex에서 열기’
- 헤더에서 무음 배너를 켜고 끌 수 있으며 설정은 재실행 후에도 유지
- `⌘K` / `Ctrl+K`로 검색, `Esc`로 선택 해제, `0`으로 지도 전체 보기
- 동작 줄이기 지원. 창을 숨기거나 최소화하면 지도 그리기를 중지하고 알림 연결은 유지
- 즐겨찾기와 동작 설정은 브라우저/앱의 로컬 저장소에만 저장

## 데이터와 한계

`$CODEX_HOME`(기본 `~/.codex`)의 `sessions/**/*.jsonl`을 읽고 추가된 완전한 줄만 처리합니다. 전체 작업 ID를 사용하여 캐릭터 충돌을 방지합니다. `session_index.jsonl`과 로컬 `state_*.sqlite`를 읽기 전용으로 열어 작업 이름과 보관 상태를 확인합니다.

Codex 공식 [App Server](https://developers.openai.com/codex/app-server)의 `account/rateLimits/read`를 5분마다 호출합니다. 새 모델 작업을 실행하지 않으며 별도 API 키를 요구하지 않습니다. 조회가 실패하면 이전 값 또는 세션 기록을 표시하고 **이전 기록**임을 명시합니다. 한도 비율은 계정 전체 값이며, 로컬 오늘 토큰과 다른 범위입니다.

최근 이틀 안에 기록이 갱신된 세션을 표시합니다. 30분 동안 기록이 없으면 ‘완료’로 추정합니다. 긴 명령 실행 중에도 이 기준이 적용될 수 있습니다. 다른 기기의 작업, 일반 ChatGPT 웹 채팅, 로컬 기록이 없는 클라우드 작업은 이 목록에 포함되지 않습니다. 포크에 복사된 과거 기록이 있으면 로컬 토큰 합계에 포함될 수 있으며 결제 금액을 계산하는 지표는 아닙니다.

HTTP 서버는 `127.0.0.1`에만 열립니다. 명령·코드 본문, 도구 결과, 인증 토큰은 화면에 보내지 않습니다. 작업 제목·프로젝트 경로·도구 이름과 집계값만 전달합니다. 파일 충돌에는 경로를 해시한 식별자를 사용합니다.

환경 변수:

- `CODEX_HOME`: Codex 기록 폴더
### 환경 변수

아래 식별자는 이전 버전과의 호환을 위해 유지합니다. 앱과 문서의 제품명은 **AgentTown(에이전트 타운)**입니다.

- `CODEXTOWN_ROOTS`: 세션 폴더 경로(여러 개는 운영체제 경로 구분자로 연결)
- `CODEXTOWN_PORT`: 포트(기본 8766)
- `CODEXTOWN_CODEX`: Codex 실행 파일
- `CODEXTOWN_PYTHON`: Python 3 실행 파일

## 검증

```sh
python3 -m unittest test_codextown -v
python3 test_claudetown.py
node test_town_scale.js
node test_wander.js
node test_travel.js
node --test app/test-notifications.js
```

`claudetown.py`는 기존 도구 분류·정적 파일·이벤트 전송 코드를 재사용하는 내부 모듈입니다. 공식 실행 진입점은 `agenttown.py`이며 기본값은 Codex 모드입니다. macOS Apple Silicon과 Windows 11 Pro x64에서 앱 실행을 검증했습니다. Windows ZIP 설치 검증 범위는 아래에 정리했습니다. 별도 NSIS EXE 설치 파일의 빌드·설치는 이 검증에 포함되지 않습니다.

## Windows x64 설치

1. [Windows 설치 ZIP](https://github.com/Harry1757/agenttown/releases/download/v1.0.1/AgentTown-Windows-x64.zip)을 받으세요. GitHub의 `Source code (zip)`은 개발용 소스입니다.
2. 압축을 모두 푼 뒤 `AgentTown-Windows` 폴더에서 `설치.cmd`를 실행하세요. 현재 사용자 폴더에 앱을 설치하고 바탕화면과 시작 메뉴에 바로가기를 만듭니다. Python과 Node.js는 별도로 설치하지 않아도 됩니다.
3. 앱이 열리면 빈 마을에서 **데모 시작**을 누르세요. 평소 Codex를 쓰는 PC에서는 실제 작업 기록이 나타날 수 있습니다. 실제 기록을 읽지 않고 데모만 보려면 Python 3.12로 소스 폴더에서 `py -3.12 agenttown.py --demo`를 실행하세요.

이 ZIP의 설치 스크립트에는 별도의 게시자 서명이 없습니다. 다운로드 폴더의 PowerShell에서 `Get-FileHash .\AgentTown-Windows-x64.zip -Algorithm SHA256`을 실행해 [공개한 해시](https://github.com/Harry1757/agenttown/releases/download/v1.0.1/AgentTown-Windows-x64.zip.sha256)와 비교할 수 있습니다.

[Windows 자동 검사](https://github.com/Harry1757/agenttown/actions/runs/50997732707)에서 1.0.1 ZIP을 풀고 설치 스크립트를 실행했습니다. 바로가기 두 개, 앱 프로세스, 내장 Python 서버, 데모 페이지와 이미지 응답을 확인했습니다. 일반 PC에서의 알림 표시와 실제 계정 연동은 이번 검사에 포함하지 않았습니다.

### 이전 버전의 Windows 실기기 검증

2026-09-15 Windows 11 Pro x64에서 WSL 없이 **AgentTown 이름의 설치본**을 검증했습니다.
이전 버전 또는 현재 AgentTown이 실행 중이면 설치가 중단되고 종료 안내가 나옵니다.
설치 전에 트레이 메뉴에서 기존 앱을 종료해 주세요. 이름이 바뀌어도 기존 사용자 데이터 폴더를 계속 사용하므로 설정과 장비를 새 폴더로 옮길 필요가 없습니다.

- ZIP 설치, 바탕화면·시작 메뉴 바로가기, 내장 Python과 Electron 앱 실행
- 이름 변경 전 프로필의 저장 값과 테스트용 장비 데이터 유지
- 한글 경로의 테스트 세션 인식, 토큰 123,456 표시, 작업 중 → 응답 요청 실시간 변경
- 세션별 구매·장착·해제·저장, 390~960px 일곱 너비에서 상점과 버튼 잘림 검사
- 주민전 15회 타격의 체력 반영, 상위 보스 3종, 승리 보상 1회 지급과 예약된 방 이동
- 세 전투의 50ms 참격 정점·240ms 복귀, 상점·도감·작업 목록 이용 중 새 전투 대기
- 390~2560px의 스킬 타격 위치, 리더보드 24개 조합, 전체 배경 어둡게 처리, 공동 토벌 체력 표시
- `AgentTown — 응답 요청` Windows 네이티브 알림의 표시 이벤트와 `silent: true`

자세한 조건과 제한은 [Windows 검증 기록](WINDOWS-VALIDATION-2026-09-15.md)에 있습니다.

이 PC에는 로그인된 Codex 실행 파일과 실제 작업 기록이 없어, 실시간 계정 한도 조회와
`codex://` 작업 바로 열기는 미검증입니다. 알림 검증은 네이티브 표시 이벤트와 무음 설정 확인이며,
Windows 배너 화면의 시각 검증이나 실제 소리 녹음 검증은 포함하지 않습니다.

### Windows ZIP 직접 만들기

현재 ZIP은 `app/package.json`에 고정한 Electron 버전과 설치된 Electron의 공식 체크섬이 모두 맞아야 생성됩니다. 저장소 루트에서 아래 명령을 실행하세요.

```sh
cd app
npm ci
node -e "require('@electron/get').downloadArtifact({version:require('./package.json').devDependencies.electron,artifactName:'electron',platform:'win32',arch:'x64'}).then(console.log)"
cd ..
# 위 명령이 출력한 ZIP 경로 사용
python3.12 tools/package-windows-zip.py "/path/to/electron-v43.10.1-win32-x64.zip"
```

공식 Python Windows 내장 런타임을 함께 넣습니다. 앱 소스·이미지·실행 엔진만 포함하며
세션·인증 정보·개인 설정은 포함하지 않습니다. ZIP 옆에 SHA-256 체크섬도 생성합니다.

## Windows EXE 설치 파일 (추가 빌드 방법)

Windows x64용 `AgentTown-1.0.1-Windows-x64-Setup.exe`를 만드는 구성이 포함되어 있습니다.
설치 파일에는 Python 실행 엔진이 들어가므로, 받는 사람은 Python이나 Node.js를 따로 설치할 필요가 없습니다.
받는 사람의 PC에 Codex 사용 기록이 있어야 캐릭터가 표시됩니다. 기본 위치는 `%USERPROFILE%\.codex`입니다.
Windows에서 직접 생성된 기록을 대상으로 하며 WSL 내부의 기록은 자동으로 찾지 않습니다.
일반 ChatGPT 웹 대화를 읽는 앱은 아닙니다.

계정 사용량은 로그인된 Codex 명령줄 실행 파일이 있을 때 조회합니다. 자동으로 찾지 못하면
`CODEXTOWN_CODEX`에 실제 `codex.exe` 경로를 지정할 수 있습니다. 계정 조회가 안 되어도 로컬 세션은 표시됩니다.
작업 바로 열기는 `codex://` 주소를 처리하는 Codex 앱이 설치되어 있어야 합니다.
알림은 Windows의 알림 설정과 방해 금지 설정을 따르며 앱은 소리를 요청하지 않습니다.

### Windows에서 빌드

빌드하는 PC에는 Python 3.12와 Node.js 22.12 이상이 필요합니다. PowerShell에서 저장소 루트를 열고 실행합니다.

```powershell
python -m pip install PyInstaller==6.22.2
npm --prefix app ci
npm --prefix app run dist:win
python tools/check-packaged-server.py app/dist/win-unpacked/resources/backend/codextown-server.exe
```

결과는 `app/dist/` 아래의 `AgentTown-*-Setup.exe`입니다.
동봉 실행 엔진은 Windows에서 빌드해야 합니다. macOS의 Python 실행 파일을 넣어 배포하지 않습니다.

### GitHub에서 빌드

`main`에 푸시하거나 변경 요청을 열면 대결 검사 두 개, 데스크톱 새 설치, 의존성 트리 검사, 전체·실행용 패키지 검사와 데스크톱 테스트가 실행됩니다.

저장소의 Actions → **Windows installer** → **Run workflow**를 실행하면
Windows에서 테스트와 빌드를 수행하고 실행 엔진의 서버·화면·이미지를 확인합니다.
성공한 실행의 `AgentTown-Windows-x64` 파일 묶음에는 설치 파일과 SHA-256 체크섬이 들어 있습니다.
이 묶음은 30일 보관되며 GitHub 로그인이 필요합니다. 누구나 내려받는 링크는 검증한 설치 파일을
공개 Releases 또는 별도 다운로드 페이지에 올려 제공해야 합니다. 이 작업은 자동 공개하지 않습니다.
현재 빌드는 서명 없는 테스트 배포용입니다. 일반 공개용 배포 전에는 Windows에서 설치·삭제,
Codex 세션 인식, 알림과 바로 열기를 확인해야 합니다.
