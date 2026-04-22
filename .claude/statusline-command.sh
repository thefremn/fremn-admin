#!/usr/bin/env bash
# FREMN Claude Code status line
input=$(cat)

user=$(whoami)
host=$(hostname -s)
cwd=$(echo "$input" | jq -r '.workspace.current_dir // .cwd // ""')
model=$(echo "$input" | jq -r '.model.display_name // ""')
used=$(echo "$input" | jq -r '.context_window.used_percentage // empty')

# user@host segment
printf '\033[32m%s@%s\033[0m' "$user" "$host"

# current working directory
if [ -n "$cwd" ]; then
  printf ' \033[34m%s\033[0m' "$cwd"
fi

# model name
if [ -n "$model" ]; then
  printf ' \033[36m[%s]\033[0m' "$model"
fi

# context usage
if [ -n "$used" ]; then
  printf ' \033[33mctx:%s%%\033[0m' "$(printf '%.0f' "$used")"
fi
