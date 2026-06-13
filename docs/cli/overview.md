---
title: CLI Overview
summary: CLI installation and setup
---

The agentinx CLI handles instance setup, diagnostics, and control-plane operations.

## Usage

```sh
pnpm agentinx --help
```

## Global Options

All commands support:

| Flag | Description |
|------|-------------|
| `--data-dir <path>` | Local agentinx data root (isolates from `~/.agentinx`) |
| `--api-base <url>` | API base URL |
| `--api-key <token>` | API authentication token |
| `--context <path>` | Context file path |
| `--profile <name>` | Context profile name |
| `--json` | Output as JSON |

Company-scoped commands also accept `--company-id <id>`.

For clean local instances, pass `--data-dir` on the command you run:

```sh
pnpm agentinx run --data-dir ./tmp/agentinx-dev
```

## Context Profiles

Store defaults to avoid repeating flags:

```sh
# Set defaults
pnpm agentinx context set --api-base http://localhost:3100 --company-id <id>

# View current context
pnpm agentinx context show

# List profiles
pnpm agentinx context list

# Switch profile
pnpm agentinx context use default
```

To avoid storing secrets in context, use an env var:

```sh
pnpm agentinx context set --api-key-env-var-name AGENTINX_API_KEY
export AGENTINX_API_KEY=...
```

Secret operations are available under `agentinx secrets`:

```sh
pnpm agentinx secrets declarations --company-id <company-id> --kind secret
pnpm agentinx secrets create --company-id <company-id> --name anthropic-api-key --value-env ANTHROPIC_API_KEY
pnpm agentinx secrets link --company-id <company-id> --name prod-stripe-key --provider aws_secrets_manager --external-ref <provider-ref>
pnpm agentinx secrets doctor --company-id <company-id>
pnpm agentinx secrets migrate-inline-env --company-id <company-id> --apply
```

Context is stored at `~/.agentinx/context.json`.

## Command Categories

The CLI has two categories:

1. **[Setup commands](/cli/setup-commands)** — instance bootstrap, diagnostics, configuration
2. **[Control-plane commands](/cli/control-plane-commands)** — issues, agents, approvals, activity
