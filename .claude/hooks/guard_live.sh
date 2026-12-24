#!/usr/bin/env bash
# PreToolUse hook: stops the agent from running commands that touch live systems.
# Claude Code runs this before every Bash/PowerShell tool call and sends the call as JSON on stdin.
# Exit 0 = allow. Exit 2 = block; whatever we print to stderr is shown to the model as the reason.

input=$(cat)

# The owner lets the agent push a claude/ branch for a pull request (DEC-021). The whole command must be exactly this,
# so a force push, another branch or a second command on the line still falls through to the block below.
command=$(node -e 'process.stdout.write(String(JSON.parse(process.argv[1]).tool_input?.command ?? ""))' "$input" 2>/dev/null)
if [[ "$command" =~ ^git\ push\ -u\ origin\ claude/[A-Za-z0-9._-]+$ ]]; then
  exit 0
fi

# shortcut: plain text match on the whole JSON, so "echo git push" is blocked too; parse the command field if that gets annoying.
if echo "$input" | grep -qiE 'git +push|supabase +db +push|vercel +(deploy|--prod)'; then
  echo "Blocked by .claude/hooks/guard_live.sh: pushing, db push and deploys need the owner's approval (AGENTS.md). Ask the owner to run it themselves." >&2
  exit 2
fi

exit 0
