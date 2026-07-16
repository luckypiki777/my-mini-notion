#!/bin/bash
# Stop 훅: 작업이 끝날 때마다
#  1) 변경된 코드 파일에서 하드코딩된 환경 설정값(키/토큰/서비스 URL 등)을 검사하고,
#  2) 코드가 참조하는 process.env / import.meta.env 키를 .env.example에 동기화한다.
input=$(cat)

# stop 훅 때문에 재개된 턴에서는 재검사하지 않음 (무한 루프 방지)
if printf '%s' "$input" | jq -e '.stop_hook_active == true' >/dev/null 2>&1; then
  exit 0
fi

cd "${CLAUDE_PROJECT_DIR:-$(pwd)}" || exit 0
git rev-parse --is-inside-work-tree >/dev/null 2>&1 || exit 0

# 이번 작업에서 변경/추가된 코드 파일
files=$({ git diff --name-only HEAD 2>/dev/null; git ls-files --others --exclude-standard 2>/dev/null; } \
  | sort -u \
  | grep -E '\.(ts|tsx|js|jsx|mjs|cjs)$' \
  | grep -vE '(^|/)(node_modules|\.next|dist|build|coverage)/')

# 1) 하드코딩 의심 값 탐지 (이미 process.env를 쓰는 줄은 제외)
findings=""
if [ -n "$files" ]; then
  while IFS= read -r f; do
    [ -f "$f" ] || continue
    hits=$(grep -niE \
      -e 'eyJ[A-Za-z0-9_-]{30,}' \
      -e 'sk-[A-Za-z0-9_-]{20,}' \
      -e 'AKIA[0-9A-Z]{16}' \
      -e 'https://[a-z0-9-]+\.supabase\.co' \
      -e '(api[_-]?key|apikey|secret|token|password|client[_-]?secret)["'"'"']?[[:space:]]*[:=][[:space:]]*["'"'"'][^"'"'"']{12,}["'"'"']' \
      "$f" 2>/dev/null | grep -v -e 'process\.env' -e 'import\.meta\.env' | cut -c1-120 | head -5)
    if [ -n "$hits" ]; then
      findings="${findings}
[${f}]
${hits}"
    fi
  done <<< "$files"
fi

# 2) 코드가 참조하는 환경 변수 키를 .env.example에 동기화 (값 없이 키만)
added=""
env_keys=$(grep -rhoE '(process\.env|import\.meta\.env)\.[A-Z][A-Z0-9_]*' \
  --include='*.ts' --include='*.tsx' --include='*.js' --include='*.jsx' --include='*.mjs' --include='*.cjs' \
  --exclude-dir=node_modules --exclude-dir=.next --exclude-dir=.git --exclude-dir=dist --exclude-dir=build \
  . 2>/dev/null | sed -E 's/.*\.([A-Z][A-Z0-9_]*)$/\1/' | sort -u)

for k in $env_keys; do
  case "$k" in NODE_ENV|CI|TZ) continue ;; esac
  if ! grep -qE "^${k}=" .env.example 2>/dev/null; then
    printf '%s=\n' "$k" >> .env.example
    added="${added} ${k}"
  fi
done

if [ -n "$findings" ]; then
  reason="변경된 파일에서 하드코딩된 환경 설정값으로 의심되는 코드가 발견되었습니다:
${findings}

해당 값을 process.env.<KEY> 참조로 바꾸고, .env.example에 키를 추가하세요(placeholder만, 실제 값 금지). .env/.env.local 파일 자체는 훅 정책상 직접 수정할 수 없으니 필요한 값은 사용자에게 안내하세요."
  jq -n --arg r "$reason" '{decision: "block", reason: $r}'
elif [ -n "$added" ]; then
  jq -n --arg m ".env.example에 누락된 환경 변수 키를 추가했습니다:${added}" '{systemMessage: $m}'
fi
exit 0
