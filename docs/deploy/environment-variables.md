---
title: Environment Variables
summary: Full environment variable reference
---

All environment variables that agentinx uses for server configuration.

## Server Configuration

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3100` | Server port |
| `AGENTINX_BIND` | `loopback` | Reachability preset: `loopback`, `lan`, `tailnet`, or `custom` |
| `AGENTINX_BIND_HOST` | (unset) | Required when `AGENTINX_BIND=custom` |
| `HOST` | `127.0.0.1` | Legacy host override; prefer `AGENTINX_BIND` for new setups |
| `DATABASE_URL` | (embedded) | PostgreSQL connection string |
| `AGENTINX_HOME` | `~/.agentinx` | Base directory for all agentinx data |
| `AGENTINX_INSTANCE_ID` | `default` | Instance identifier (for multiple local instances) |
| `AGENTINX_DEPLOYMENT_MODE` | `local_trusted` | Runtime mode override |
| `AGENTINX_DEPLOYMENT_EXPOSURE` | `private` | Exposure policy when deployment mode is `authenticated` |
| `AGENTINX_API_URL` | (auto-derived) | agentinx API base URL. When set externally (e.g., via Kubernetes ConfigMap, load balancer, or reverse proxy), the server preserves the value instead of deriving it from the listen host and port. Useful for deployments where the public-facing URL differs from the local bind address. |

## Secrets

| Variable | Default | Description |
|----------|---------|-------------|
| `AGENTINX_SECRETS_MASTER_KEY` | (from file) | 32-byte encryption key (base64/hex/raw) |
| `AGENTINX_SECRETS_MASTER_KEY_FILE` | `~/.agentinx/.../secrets/master.key` | Path to key file |
| `AGENTINX_SECRETS_STRICT_MODE` | `false` | Require secret refs for sensitive env vars |

## Agent Runtime (Injected into agent processes)

These are set automatically by the server when invoking agents:

| Variable | Description |
|----------|-------------|
| `AGENTINX_AGENT_ID` | Agent's unique ID |
| `AGENTINX_COMPANY_ID` | Company ID |
| `AGENTINX_API_URL` | agentinx API base URL (inherits the server-level value; see Server Configuration above) |
| `AGENTINX_API_KEY` | Short-lived JWT for API auth |
| `AGENTINX_RUN_ID` | Current heartbeat run ID |
| `AGENTINX_TASK_ID` | Issue that triggered this wake |
| `AGENTINX_WAKE_REASON` | Wake trigger reason |
| `AGENTINX_WAKE_COMMENT_ID` | Comment that triggered this wake |
| `AGENTINX_APPROVAL_ID` | Resolved approval ID |
| `AGENTINX_APPROVAL_STATUS` | Approval decision |
| `AGENTINX_LINKED_ISSUE_IDS` | Comma-separated linked issue IDs |

## LLM Provider Keys (for adapters)

| Variable | Description |
|----------|-------------|
| `ANTHROPIC_API_KEY` | Anthropic API key (for Claude Local adapter) |
| `OPENAI_API_KEY` | OpenAI API key (for Codex Local adapter) |
