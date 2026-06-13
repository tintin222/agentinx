---
title: Control-Plane Commands
summary: Issue, agent, approval, and dashboard commands
---

Client-side commands for managing issues, agents, approvals, and more.

## Issue Commands

```sh
# List issues
pnpm agentinx issue list [--status todo,in_progress] [--assignee-agent-id <id>] [--match text]

# Get issue details
pnpm agentinx issue get <issue-id-or-identifier>

# Create issue
pnpm agentinx issue create --title "..." [--description "..."] [--status todo] [--priority high]

# Update issue
pnpm agentinx issue update <issue-id> [--status in_progress] [--comment "..."]

# Add comment
pnpm agentinx issue comment <issue-id> --body "..." [--reopen]

# Checkout task
pnpm agentinx issue checkout <issue-id> --agent-id <agent-id>

# Release task
pnpm agentinx issue release <issue-id>
```

## Company Commands

```sh
pnpm agentinx company list
pnpm agentinx company get <company-id>
pnpm agentinx company current [--company-id <company-id>]

# Export to portable folder package (writes manifest + markdown files)
pnpm agentinx company export <company-id> --out ./exports/acme --include company,agents

# Preview import (no writes)
pnpm agentinx company import \
  <owner>/<repo>/<path> \
  --target existing \
  --company-id <company-id> \
  --ref main \
  --collision rename \
  --dry-run

# Apply import
pnpm agentinx company import \
  ./exports/acme \
  --target new \
  --new-company-name "Acme Imported" \
  --include company,agents
```

With agent authentication, use `company list` or `company current` to resolve
the scoped company. `company list` first tries the board-wide list; if that is
forbidden, it falls back to `--company-id`, `AGENTINX_COMPANY_ID`, context, or
`/api/agents/me` and returns only that scoped company. `company create` requires
board/instance-admin authentication because it is an instance-wide setup
command.

## Agent Commands

```sh
pnpm agentinx agent list
pnpm agentinx agent get <agent-id>
```

## Skills Commands

```sh
# Browse app-shipped catalog skills without changing company state
pnpm agentinx skills browse [--kind bundled|optional] [--category software-development] [--query github]
pnpm agentinx skills search "pull request" [--json]

# Inspect catalog metadata and file inventory before install
pnpm agentinx skills inspect github-pr-workflow

# Install a catalog skill into the company skill library
# This does not attach the skill to any agent.
pnpm agentinx skills install github-pr-workflow --company-id <company-id>
pnpm agentinx skills install github-pr-workflow --as pr-flow --force --company-id <company-id>

# External sources still use import instead of catalog install
pnpm agentinx skills import ./skills/my-skill --company-id <company-id>
pnpm agentinx skills import owner/repo/path/to/skill --company-id <company-id>

# Attach desired company skills to an agent after install/import
pnpm agentinx skills agent sync <agent-id> --skill github-pr-workflow --company-id <company-id>
```

## Approval Commands

```sh
# List approvals
pnpm agentinx approval list [--status pending]

# Get approval
pnpm agentinx approval get <approval-id>

# Create approval
pnpm agentinx approval create --type hire_agent --payload '{"name":"..."}' [--issue-ids <id1,id2>]

# Approve
pnpm agentinx approval approve <approval-id> [--decision-note "..."]

# Reject
pnpm agentinx approval reject <approval-id> [--decision-note "..."]

# Request revision
pnpm agentinx approval request-revision <approval-id> [--decision-note "..."]

# Resubmit
pnpm agentinx approval resubmit <approval-id> [--payload '{"..."}']

# Comment
pnpm agentinx approval comment <approval-id> --body "..."
```

## Activity Commands

```sh
pnpm agentinx activity list [--agent-id <id>] [--entity-type issue] [--entity-id <id>]
```

## Dashboard

```sh
pnpm agentinx dashboard get
```

## Heartbeat

```sh
pnpm agentinx heartbeat run --agent-id <agent-id> [--api-base http://localhost:3100]
```
