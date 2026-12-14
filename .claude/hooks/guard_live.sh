#!/usr/bin/env bash
# PreToolUse hook: stops the agent from running commands that touch live systems.
# Claude Code runs this before every Bash/PowerShell tool call and sends the call as JSON on stdin.
# Exit 0 = allow. Exit 2 = block; whatever we print to stderr is shown to the model as the reason.

input=$(cat)

# shortcut: plain text match on the whole JSON, so "echo git push" is blocked too; parse the command field if that gets annoying.
if echo "$input" | grep -qiE 'git +push|supabase +db +push|vercel +(deploy|--prod)'; then
  echo "Blocked by .claude/hooks/guard_live.sh: pushing, db push and deploys need the owner's approval (AGENTS.md). Ask the owner to run it themselves." >&2
  exit 2
fi

exit 0
