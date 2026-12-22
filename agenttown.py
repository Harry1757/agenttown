#!/usr/bin/env python3
"""AgentTown launcher for local Codex or Claude Code sessions."""
import argparse
import sys


def main():
    parser = argparse.ArgumentParser(description='AgentTown — 로컬 AI 세션 작업실')
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--demo', action='store_true', help='실제 기록과 계정 조회 없이 예시 마을 열기')
    mode.add_argument('--provider', choices=('codex', 'claude'), default='codex',
                      help='읽을 세션 제공자 (기본: codex)')
    options, remaining = parser.parse_known_args()
    sys.argv = [sys.argv[0], *remaining]
    if options.provider == 'claude':
        from claudetown import main as serve
        return serve()
    from codextown import main as serve
    return serve(demo_only=options.demo)


if __name__ == '__main__':
    main()
