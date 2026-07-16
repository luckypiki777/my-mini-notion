#!/bin/bash
# PreToolUse 훅: .env 계열 파일(.env, .env.local, .env.production 등)의
# 읽기/수정/삭제를 차단한다. .env.example / .env.sample / .env.template 은 허용.
input=$(cat)
tool=$(printf '%s' "$input" | jq -r '.tool_name // empty')

case "$tool" in
  Read|Edit|Write) targets=$(printf '%s' "$input" | jq -r '.tool_input.file_path // empty') ;;
  Bash)            targets=$(printf '%s' "$input" | jq -r '.tool_input.command // empty') ;;
  Glob)            targets=$(printf '%s' "$input" | jq -r '[(.tool_input.pattern // empty), (.tool_input.path // empty)] | join(" ")') ;;
  Grep)            targets=$(printf '%s' "$input" | jq -r '[(.tool_input.path // empty), (.tool_input.glob // empty)] | join(" ")') ;;
  *)               exit 0 ;;
esac

[ -z "$targets" ] && exit 0

# 허용 대상(.env.example 등)을 먼저 제거한 뒤 .env 참조가 남아 있는지 검사
stripped=$(printf '%s' "$targets" | sed -E 's/\.env\.(example|sample|template)//g')

# ".env"가 파일 토큰으로 등장하는 경우만 매치
# (process.env.X 코드 참조, process\.env 같은 정규식 이스케이프는 제외)
if printf '%s' "$stripped" | grep -qE '(^|[^A-Za-z0-9_\\])\.env([^A-Za-z0-9_]|$)'; then
  jq -n '{
    hookSpecificOutput: {
      hookEventName: "PreToolUse",
      permissionDecision: "deny",
      permissionDecisionReason: ".env 파일(.env, .env.local 등)에 대한 읽기/수정/삭제는 훅 정책으로 차단됩니다. .env.example만 수정할 수 있으며, 실제 값이 필요하면 사용자에게 직접 요청하세요."
    }
  }'
fi
exit 0
