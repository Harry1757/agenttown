# AgentTown 1.0.1 · Apple Silicon Mac 설치 안내

## 준비

- Apple Silicon(M 시리즈) Mac, macOS 12 이상이 필요합니다. Intel Mac용 실행 파일은 포함하지 않습니다.
- **Python 3.9 이상을 별도로 준비하세요.** 로컬 서버는 Python 표준 라이브러리를 사용합니다. Python이 없다면 [Python 공식 macOS 다운로드](https://www.python.org/downloads/macos/)에서 3.13 계열 설치 프로그램을 받아 기본 옵션으로 설치하세요. 이미 Python 3.12가 있다면 그대로 사용해도 됩니다.
- 앱 실행에 Node.js, npm, Xcode나 추가 Python 패키지는 필요 없습니다. 데모에는 Codex 계정도 필요 없습니다.

## 설치와 첫 실행

1. [GitHub 정식 릴리스](https://github.com/Harry1757/agenttown/releases/tag/v1.0.1)에서 **AgentTown-1.0.1-macOS-arm64.zip**을 받으세요. GitHub가 자동으로 제공하는 Source code에는 앱이 들어 있지 않습니다.
2. 기존 AgentTown을 쓰고 있다면 메뉴 막대에서 **종료**를 누르세요. 창만 닫으면 앱이 계속 실행됩니다. 직접 시작한 AgentTown 서버도 먼저 종료하세요.
3. Finder에서 ZIP을 두 번 클릭하고 풀린 `AgentTown.app`을 응용 프로그램 폴더에 옮겨 여세요. 처음 열 때 macOS가 인터넷에서 받은 앱인지 확인할 수 있습니다.
4. 빈 마을에서 **데모 시작 → 응답 요청 보기 → 예시 답변 보내기 → 데모 종료**를 눌러 보세요. 두 캐릭터와 작업 상태 변화를 확인할 수 있습니다. 데모에서 바꾼 장비와 설정은 저장하지 않습니다.

일반 앱은 이 Mac의 Codex 세션을 표시합니다. 실제 작업을 보려면 로컬 Codex 기록이 필요하고, 작업 바로 열기에는 Codex 앱이 필요합니다. 앱 안에서 데모를 보는 동안에도 일반 서버는 기존 기록을 읽을 수 있습니다. 실제 기록 읽기와 계정 조회를 완전히 끄고 체험하려면 [소스 코드](https://github.com/Harry1757/agenttown/tree/v1.0.1)를 따로 받아 루트 폴더에서 `python3 agenttown.py --demo`를 실행하세요. 종료하려면 터미널에서 Control+C를 누르세요.

## 실행되지 않을 때

터미널에서 `python3 --version`으로 버전을 확인하세요. Finder에서 Python을 찾지 못하면 공식 설치 프로그램을 사용하거나, 앱을 완전히 종료한 뒤 다음과 같이 Python 실행 파일을 직접 지정하세요.

```sh
CODEXTOWN_PYTHON="$(command -v python3)" /Applications/AgentTown.app/Contents/MacOS/AgentTown
```

기본 주소는 `http://127.0.0.1:8766`입니다. 다른 프로그램이 이 포트를 사용 중이면 위 명령 앞에 `CODEXTOWN_PORT=18766 `을 붙여 빈 포트로 실행할 수 있습니다.

## 다운로드 파일 확인

같은 릴리스의 `.zip.sha256` 파일도 ZIP과 같은 폴더에 받으세요. 터미널에서 해당 폴더로 이동한 뒤 아래 명령으로 파일이 일치하는지 확인할 수 있습니다. 결과가 `OK`일 때 압축을 푸세요.

```sh
shasum -a 256 -c AgentTown-1.0.1-macOS-arm64.zip.sha256
```
