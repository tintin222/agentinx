---
title: Setup Commands
summary: Onboard, run, doctor, and configure
---

Instance setup and diagnostics commands.

## `agentinx run`

One-command bootstrap and start:

```sh
pnpm agentinx run
```

Does:

1. Auto-onboards if config is missing
2. Runs `agentinx doctor` with repair enabled
3. Starts the server when checks pass

Choose a specific instance:

```sh
pnpm agentinx run --instance dev
```

## `agentinx onboard`

Interactive first-time setup:

```sh
pnpm agentinx onboard
```

If agentinx is already configured, rerunning `onboard` keeps the existing config in place. Use `agentinx configure` to change settings on an existing install.

First prompt:

1. `Quickstart` (recommended): local defaults (embedded database, no LLM provider, local disk storage, default secrets)
2. `Advanced setup`: full interactive configuration

Start immediately after onboarding:

```sh
pnpm agentinx onboard --run
```

Non-interactive defaults + immediate start (opens browser on server listen):

```sh
pnpm agentinx onboard --yes
```

On an existing install, `--yes` now preserves the current config and just starts agentinx with that setup.

## `agentinx doctor`

Health checks with optional auto-repair:

```sh
pnpm agentinx doctor
pnpm agentinx doctor --repair
```

Validates:

- Server configuration
- Database connectivity
- Secrets adapter configuration, including AWS Secrets Manager non-secret env
  config when selected
- Storage configuration
- Missing key files

## `agentinx configure`

Update configuration sections:

```sh
pnpm agentinx configure --section server
pnpm agentinx configure --section secrets
pnpm agentinx configure --section storage
```

`--section secrets` updates the deployment-level provider used as the fallback
for secrets that do not target a specific company vault. Per-company provider
vaults (named instances, default vault selection, multiple vaults per provider,
coming-soon GCP/Vault) live in the board UI under
`Company Settings → Secrets → Provider vaults` and the
`/api/companies/{companyId}/secret-provider-configs` API.

## `agentinx env`

Show resolved environment configuration:

```sh
pnpm agentinx env
```

This now includes bind-oriented deployment settings such as `AGENTINX_BIND` and `AGENTINX_BIND_HOST` when configured.

## `agentinx allowed-hostname`

Allow a private hostname for authenticated/private mode:

```sh
pnpm agentinx allowed-hostname my-tailscale-host
```

## Local Storage Paths

| Data | Default Path |
|------|-------------|
| Config | `~/.agentinx/instances/default/config.json` |
| Database | `~/.agentinx/instances/default/db` |
| Logs | `~/.agentinx/instances/default/logs` |
| Storage | `~/.agentinx/instances/default/data/storage` |
| Secrets key | `~/.agentinx/instances/default/secrets/master.key` |

Override with:

```sh
AGENTINX_HOME=/custom/home AGENTINX_INSTANCE_ID=dev pnpm agentinx run
```

Or pass `--data-dir` directly on any command:

```sh
pnpm agentinx run --data-dir ./tmp/agentinx-dev
pnpm agentinx doctor --data-dir ./tmp/agentinx-dev
```
