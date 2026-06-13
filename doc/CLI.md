# CLI Reference

agentinx CLI now supports both:

- instance setup/diagnostics (`onboard`, `doctor`, `configure`, `env`, `allowed-hostname`, `env-lab`)
- control-plane client operations (issues, approvals, agents, activity, dashboard)

## Base Usage

Use repo script in development:

```sh
pnpm agentinx --help
```

First-time local bootstrap + run:

```sh
pnpm agentinx run
```

Choose local instance:

```sh
pnpm agentinx run --instance dev
```

## Deployment Modes

Mode taxonomy and design intent are documented in `doc/DEPLOYMENT-MODES.md`.

Current CLI behavior:

- `agentinx onboard` and `agentinx configure --section server` set deployment mode in config
- server onboarding/configure ask for reachability intent and write `server.bind`
- `agentinx run --bind <loopback|lan|tailnet>` passes a quickstart bind preset into first-run onboarding when config is missing
- runtime can override mode with `AGENTINX_DEPLOYMENT_MODE`
- `agentinx run` and `agentinx doctor` still do not expose a direct low-level `--mode` flag

Canonical behavior is documented in `doc/DEPLOYMENT-MODES.md`.

Allow an authenticated/private hostname (for example custom Tailscale DNS):

```sh
pnpm agentinx allowed-hostname dotta-macbook-pro
```

Bring up the default local SSH fixture for environment testing:

```sh
pnpm agentinx env-lab up
pnpm agentinx env-lab doctor
pnpm agentinx env-lab status --json
pnpm agentinx env-lab down
```

All client commands support:

- `--data-dir <path>`
- `--api-base <url>`
- `--api-key <token>`
- `--context <path>`
- `--profile <name>`
- `--json`

Company-scoped commands also support `--company-id <id>`.

API base resolution order:

1. `--api-base <url>`
2. `AGENTINX_API_URL`
3. selected context profile `apiBase`
4. local agentinx config server port
5. `http://localhost:3100`

Connection failures include the attempted URL and a `GET /api/health` check hint.

## Connect Wizard

```sh
pnpm agentinx connect
```

`connect` confirms the resolved API base, verifies `GET /api/health`, authenticates board access when needed, and saves a persona-aware profile:

- `persona=board` for board operator profiles
- `persona=agent` with `agentId` and `agentName` for agent profiles

Profiles store token env-var names, not plaintext tokens. The wizard prints shell exports for the newly created token.

Use `--data-dir` on any CLI command to isolate all default local state (config/context/db/logs/storage/secrets) away from `~/.agentinx`:

```sh
pnpm agentinx run --data-dir ./tmp/agentinx-dev
pnpm agentinx issue list --data-dir ./tmp/agentinx-dev
```

## Context Profiles

Store local defaults in `~/.agentinx/context.json`:

```sh
pnpm agentinx context set --api-base http://localhost:3100 --company-id <company-id>
pnpm agentinx context set --persona agent --agent-id <agent-id> --api-key-env-var-name AGENTINX_API_KEY
pnpm agentinx context show
pnpm agentinx context list
pnpm agentinx context use default
```

To avoid storing secrets in context, set `apiKeyEnvVarName` and keep the key in env:

```sh
pnpm agentinx context set --api-key-env-var-name AGENTINX_API_KEY
export AGENTINX_API_KEY=...
```

## Company Commands

```sh
pnpm agentinx company list
pnpm agentinx company get <company-id>
pnpm agentinx company current [--company-id <company-id>]
pnpm agentinx company stats
pnpm agentinx company create --payload-json '{...}'
pnpm agentinx company update <company-id> --payload-json '{...}'
pnpm agentinx company branding:update <company-id> --payload-json '{...}'
pnpm agentinx company archive <company-id>
pnpm agentinx company export <company-id> --out ./company --include company,agents,projects,issues,skills
pnpm agentinx company export:preview <company-id> --payload-json '{...}'
pnpm agentinx company export:api <company-id> --payload-json '{...}'
pnpm agentinx company import ./company --target new --new-company-name "Imported Company"
pnpm agentinx company import:preview <company-id> --payload-json '{...}'
pnpm agentinx company import:apply <company-id> --payload-json '{...}'
pnpm agentinx company delete <company-id-or-prefix> --yes --confirm <same-id-or-prefix>
```

Examples:

```sh
pnpm agentinx company delete PAP --yes --confirm PAP
pnpm agentinx company delete 5cbe79ee-acb3-4597-896e-7662742593cd --yes --confirm 5cbe79ee-acb3-4597-896e-7662742593cd
```

Notes:

- With agent authentication, `company list` and `company current` are
  agent-safe company selectors. `company list` first tries the board-wide list;
  if that is forbidden, it uses `--company-id`, `AGENTINX_COMPANY_ID`, context,
  or `/api/agents/me` and then reads only that scoped company.
- `company create` requires board/instance-admin authentication because it is
  an instance-wide setup command.
- Deletion is server-gated by `AGENTINX_ENABLE_COMPANY_DELETION`.
- With agent authentication, company deletion is company-scoped. Use the current company ID/prefix (for example via `--company-id` or `AGENTINX_COMPANY_ID`), not another company.

## Issue Commands

```sh
pnpm agentinx issue list --company-id <company-id> [--status todo,in_progress] [--assignee-agent-id <agent-id>] [--match text]
pnpm agentinx issue get <issue-id-or-identifier>
pnpm agentinx issue create --company-id <company-id> --title "..." [--description "..."] [--status todo] [--priority high]
pnpm agentinx issue update <issue-id> [--status in_progress] [--comment "..."]
pnpm agentinx issue delete <issue-id> --yes
pnpm agentinx issue comment <issue-id> --body "..." [--reopen]
pnpm agentinx issue comments <issue-id> [--limit 50]
pnpm agentinx issue comment:get <issue-id> <comment-id>
pnpm agentinx issue comment:delete <issue-id> <comment-id>
pnpm agentinx issue runs <issue-id-or-identifier>
pnpm agentinx issue live-runs <issue-id-or-identifier>
pnpm agentinx issue active-run <issue-id-or-identifier>
pnpm agentinx issue heartbeat-context <issue-id>
pnpm agentinx issue checkout <issue-id> --agent-id <agent-id> [--expected-statuses todo,backlog,blocked]
pnpm agentinx issue release <issue-id>
pnpm agentinx issue force-release <issue-id>
```

Issue subresources are exposed as agentinx API wrappers. Commands that map to broad server schemas accept JSON payloads and validate them with shared schemas before sending.

```sh
pnpm agentinx issue child:create <issue-id> --payload-json '{"title":"Child task"}'
pnpm agentinx issue approvals <issue-id>
pnpm agentinx issue approval:link <issue-id> <approval-id>
pnpm agentinx issue approval:unlink <issue-id> <approval-id>
pnpm agentinx issue read <issue-id>
pnpm agentinx issue unread <issue-id>
pnpm agentinx issue archive <issue-id>
pnpm agentinx issue unarchive <issue-id>
pnpm agentinx issue recovery-actions <issue-id>
pnpm agentinx issue recovery:resolve <issue-id> --outcome restored --source-issue-status todo
```

```sh
pnpm agentinx issue documents <issue-id> [--include-system]
pnpm agentinx issue document:get <issue-id> <key>
pnpm agentinx issue document:put <issue-id> <key> --body-file ./plan.md [--title Plan]
pnpm agentinx issue document:lock <issue-id> <key>
pnpm agentinx issue document:unlock <issue-id> <key>
pnpm agentinx issue document:revisions <issue-id> <key>
pnpm agentinx issue document:restore <issue-id> <key> <revision-id>
pnpm agentinx issue document:delete <issue-id> <key>
```

```sh
pnpm agentinx issue work-products <issue-id>
pnpm agentinx issue work-product:create <issue-id> --payload-json '{"type":"pull_request","provider":"github","title":"PR"}'
pnpm agentinx issue work-product:update <work-product-id> --payload-json '{"status":"archived"}'
pnpm agentinx issue work-product:delete <work-product-id>
pnpm agentinx issue interactions <issue-id>
pnpm agentinx issue interaction:create <issue-id> --payload-json '{"kind":"request_confirmation","payload":{"version":1,"prompt":"Continue?"}}'
pnpm agentinx issue interaction:accept <issue-id> <interaction-id> [--selected-client-keys key1,key2]
pnpm agentinx issue interaction:reject <issue-id> <interaction-id> [--reason "..."]
pnpm agentinx issue interaction:respond <issue-id> <interaction-id> --answers-json '[{"questionId":"q1","optionIds":["yes"]}]'
pnpm agentinx issue interaction:cancel <issue-id> <interaction-id> [--reason "..."]
```

```sh
pnpm agentinx issue tree-state <issue-id>
pnpm agentinx issue tree-preview <issue-id> --payload-json '{"mode":"pause"}'
pnpm agentinx issue tree-holds <issue-id> [--status active] [--include-members]
pnpm agentinx issue tree-hold:create <issue-id> --payload-json '{"mode":"pause","reason":"review"}'
pnpm agentinx issue tree-hold:get <issue-id> <hold-id>
pnpm agentinx issue tree-hold:release <issue-id> <hold-id> [--payload-json '{"reason":"done"}']
pnpm agentinx issue attachments <issue-id>
pnpm agentinx issue attachment:upload <issue-id> --company-id <company-id> --file ./artifact.txt
pnpm agentinx issue attachment:download <attachment-id> [--out ./artifact.txt]
pnpm agentinx issue attachment:delete <attachment-id>
pnpm agentinx issue label:list --company-id <company-id>
pnpm agentinx issue label:create --company-id <company-id> --name bug --color '#ff0000'
pnpm agentinx issue label:delete <label-id>
pnpm agentinx issue feedback:votes <issue-id>
pnpm agentinx issue feedback:vote <issue-id> --payload-json '{"targetType":"issue_comment","targetId":"...","vote":"up"}'
```

## Project Commands

```sh
pnpm agentinx project list --company-id <company-id>
pnpm agentinx project get <project-id-or-shortname> [--company-id <company-id>]
pnpm agentinx project create --company-id <company-id> --name "Launch Site" [--goal-ids <id1,id2>] [--lead-agent-id <id>]
pnpm agentinx project update <project-id-or-shortname> [--status in_progress] [--company-id <company-id>]
pnpm agentinx project delete <project-id-or-shortname> --yes [--company-id <company-id>]
```

Advanced project fields accept JSON:

```sh
pnpm agentinx project create --company-id <company-id> --name "Ops" --env-json '{"OPENAI_API_KEY":{"kind":"secret","secretName":"openai-api-key"}}'
pnpm agentinx project update <project-id> --execution-workspace-policy-json '{"enabled":true,"defaultMode":"shared_workspace"}'
```

## Goal Commands

```sh
pnpm agentinx goal list --company-id <company-id>
pnpm agentinx goal get <goal-id>
pnpm agentinx goal create --company-id <company-id> --title "Grow revenue" [--level company] [--status active]
pnpm agentinx goal update <goal-id> [--title "..."] [--status achieved]
pnpm agentinx goal delete <goal-id> --yes
```

## Agent Commands

```sh
pnpm agentinx agent list --company-id <company-id>
pnpm agentinx agent get <agent-id>
pnpm agentinx agent create --company-id <company-id> --payload-json '{"name":"Builder","adapterType":"codex_local"}'
pnpm agentinx agent hire --company-id <company-id> --payload-json '{...}'
pnpm agentinx agent update <agent-id> --payload-json '{"title":"Senior Builder"}'
pnpm agentinx agent delete <agent-id> --yes
pnpm agentinx agent me
pnpm agentinx agent inbox
pnpm agentinx agent inbox-mine --user-id <board-user-id>
pnpm agentinx agent wake <agent-id-or-shortname> [--company-id <company-id>] [--reason "..."] [--payload '{"issueId":"..."}']
pnpm agentinx agent pause <agent-id>
pnpm agentinx agent resume <agent-id>
pnpm agentinx agent approve <agent-id>
pnpm agentinx agent terminate <agent-id>
pnpm agentinx agent heartbeat:invoke <agent-id>
pnpm agentinx agent claude-login <agent-id>
pnpm agentinx agent local-cli <agent-id-or-shortname> --company-id <company-id>
```

Agent configuration and runtime endpoints:

```sh
pnpm agentinx agent permissions:update <agent-id> --payload-json '{"canCreateAgents":true,"canAssignTasks":true}'
pnpm agentinx agent configuration <agent-id>
pnpm agentinx agent config-revisions <agent-id>
pnpm agentinx agent config-revision:get <agent-id> <revision-id>
pnpm agentinx agent config-revision:rollback <agent-id> <revision-id>
pnpm agentinx agent runtime-state <agent-id>
pnpm agentinx agent runtime-state:reset-session <agent-id> [--task-key <key>]
pnpm agentinx agent task-sessions <agent-id>
pnpm agentinx agent skills <agent-id>
pnpm agentinx agent skills:sync <agent-id> --desired-skills agentinx,github
pnpm agentinx agent instructions-path:update <agent-id> --payload-json '{"path":"/path/to/AGENTS.md"}'
pnpm agentinx agent instructions-bundle <agent-id>
pnpm agentinx agent instructions-bundle:update <agent-id> --payload-json '{"mode":"managed"}'
pnpm agentinx agent instructions-file:get <agent-id> --path AGENTS.md
pnpm agentinx agent instructions-file:put <agent-id> --path AGENTS.md --content-file ./AGENTS.md
pnpm agentinx agent instructions-file:delete <agent-id> --path AGENTS.md
```

`agent local-cli` is the quickest way to run local Claude/Codex manually as a agentinx agent:

- creates a new long-lived agent API key
- installs missing agentinx skills into `~/.codex/skills` and `~/.claude/skills`
- prints `export ...` lines for `AGENTINX_API_URL`, `AGENTINX_COMPANY_ID`, `AGENTINX_AGENT_ID`, and `AGENTINX_API_KEY`

Example for shortname-based local setup:

```sh
pnpm agentinx agent local-cli codexcoder --company-id <company-id>
pnpm agentinx agent local-cli claudecoder --company-id <company-id>
```

## Token Commands

Agent API keys are scoped to one company and one agent. Plaintext tokens are printed once at creation.

```sh
pnpm agentinx token agent create --company-id <company-id> --agent <agent-id-or-name> --name external-worker
pnpm agentinx token agent list --company-id <company-id> --agent <agent-id-or-name>
pnpm agentinx token agent revoke --company-id <company-id> --agent <agent-id-or-name> <key-id>
```

Named board API keys use the board authorization model, support revocation and expiration metadata, and are audited server-side.

```sh
pnpm agentinx token board create --company-id <company-id> --name external-admin
pnpm agentinx token board create --name short-lived --ttl-days 7
pnpm agentinx token board list
pnpm agentinx token board revoke <key-id>
```

## Run Commands

`agentinx run` without a subcommand still bootstraps and starts a local agentinx instance. The subcommands below inspect and control API heartbeat runs.

```sh
pnpm agentinx run list --company-id <company-id> [--agent-id <agent-id>] [--limit 50]
pnpm agentinx run live --company-id <company-id> [--limit 50] [--min-count 0]
pnpm agentinx run get <run-id>
pnpm agentinx run events <run-id> [--after-seq 0] [--limit 200]
pnpm agentinx run log <run-id> [--offset 0] [--limit-bytes 16384] [--text]
pnpm agentinx run cancel <run-id>
pnpm agentinx run issues <run-id>
pnpm agentinx run workspace-operations <run-id>
pnpm agentinx run workspace-log <operation-id> [--offset 0] [--limit-bytes 16384] [--text]
pnpm agentinx run watchdog-decision <run-id> --decision continue [--reason "..."]
```

## Routine Commands

`agentinx routines disable-all` remains the local maintenance command. The singular `routine` group maps to the REST API.

```sh
pnpm agentinx routine list --company-id <company-id> [--project-id <project-id>]
pnpm agentinx routine create --company-id <company-id> --payload-json '{...}'
pnpm agentinx routine get <routine-id>
pnpm agentinx routine update <routine-id> --payload-json '{...}'
pnpm agentinx routine revisions <routine-id>
pnpm agentinx routine revision:restore <routine-id> <revision-id>
pnpm agentinx routine runs <routine-id> [--limit 50]
pnpm agentinx routine run <routine-id> [--payload-json '{...}']
pnpm agentinx routine trigger:create <routine-id> --payload-json '{...}'
pnpm agentinx routine trigger:update <trigger-id> --payload-json '{...}'
pnpm agentinx routine trigger:delete <trigger-id>
pnpm agentinx routine trigger:rotate-secret <trigger-id>
pnpm agentinx routine trigger:fire <public-id> [--payload-json '{...}']
```

## Prompt Handoff

Prompt handoff creates agentinx work. It does not create a chat session.

```sh
pnpm agentinx agent-prompt <agent-name-or-id> <agent-api-key> "Prompt here"
pnpm agentinx agent prompt --agent <agent-name-or-id> --api-key-env AGENTINX_API_KEY "Prompt here"
pnpm agentinx agent prompt --profile my-agent "Prompt here"
pnpm agentinx board prompt --company-id <company-id> --agent <agent-name-or-id> "Prompt here"
```

By default the command creates a `todo` issue assigned to the target agent and wakes the agent. Use `--issue <issue-id>` to add a comment to existing work, and `--no-wake` to skip the wakeup.

## Skills Commands

`agentinx skills` covers three distinct operations:

1. **Company install** — adds or updates a row in `company_skills` for the
   whole company. This is what `skills install`, `skills import`, `skills create`,
   and `skills scan-projects` do.
2. **Agent attach** — replaces an agent's *desired* company skill set
   (`skills agent sync`/`clear`). This is a desired-state operation on the
   agent's adapter config; it does not change the company library.
3. **Adapter runtime sync** — the adapter reconciles the desired skill set
   with files on disk and reports an `AgentSkillSnapshot` (`skills agent list`).
   `skills agent sync` triggers this automatically after updating desired state.

Required agentinx runtime skills (heartbeat, etc.) remain server-enforced and
are added on top of whatever the desired set names.

### Catalog (app-shipped skills)

The agentinx app ships a curated catalog under `@agentinx/skills-catalog`.
Browse and inspect commands never mutate company state; `install` adds a catalog
skill to the company library.

```sh
pnpm agentinx skills browse [--kind bundled|optional] [--category <slug>] [--query <text>]
pnpm agentinx skills search "<text>" [--kind bundled|optional] [--category <slug>]
pnpm agentinx skills inspect <catalog-id-or-key-or-slug>
pnpm agentinx skills install <catalog-id-or-key-or-slug> [--as <slug>] [--force] --company-id <company-id>
```

Catalog semantics:

- **Bundled** skills live in `packages/skills-catalog/catalog/bundled/<category>/<slug>`
  and are recommended defaults for most companies. They use canonical key
  `agentinx/bundled/<category>/<slug>`.
- **Optional** skills live in `packages/skills-catalog/catalog/optional/<category>/<slug>`
  and are role-specific or domain-specific (browser, AWS ops, etc.). Same key
  shape with `optional` in place of `bundled`.
- `skills install` materializes the catalog files into a company-managed skill
  directory and records provenance (`catalogId`, `catalogKey`, `packageVersion`,
  `originHash`, …) so future updates and audit decisions stay consistent.
- `--as <slug>` overrides the company skill slug. `--force` may replace a
  same-key catalog-managed skill but never bypasses hard validation or hard-stop
  audit findings.

Examples:

```sh
pnpm agentinx skills browse --kind bundled --company-id <company-id>
pnpm agentinx skills search "pull request" --kind bundled
pnpm agentinx skills inspect github-pr-workflow
pnpm agentinx skills install github-pr-workflow --company-id <company-id>
pnpm agentinx skills install agentinx:optional:browser:agent-browser --company-id <company-id>
```

External GitHub, skills.sh, local-path, and URL sources still go through
`skills import`; catalog commands are for the app-shipped catalog only.

### Company library

```sh
pnpm agentinx skills list --company-id <company-id>
pnpm agentinx skills show <skill-id-or-key-or-slug> --company-id <company-id>
pnpm agentinx skills file <skill-id-or-key-or-slug> [--path SKILL.md] --company-id <company-id>
pnpm agentinx skills import <source> --company-id <company-id>
pnpm agentinx skills create --name "Review PRs" [--slug review-prs] [--description "..."] [--body-file SKILL.md] --company-id <company-id>
pnpm agentinx skills scan-projects [--project-id <id>...] [--workspace-id <id>...] --company-id <company-id>
pnpm agentinx skills check [skill-id-or-key-or-slug] --company-id <company-id>
pnpm agentinx skills update <skill-id-or-key-or-slug> [--force] --company-id <company-id>
pnpm agentinx skills update --all [--force] --company-id <company-id>
pnpm agentinx skills audit [skill-id-or-key-or-slug] --company-id <company-id>
pnpm agentinx skills reset <skill-id-or-key-or-slug> [--yes] [--force] --company-id <company-id>
pnpm agentinx skills remove <skill-id-or-key-or-slug> --yes --company-id <company-id>
```

`skills import <source>` accepts a skills.sh URL, the equivalent
`<owner>/<repo>/<skill>` shorthand, a GitHub URL, a local path, or an
`npx skills add …` command. See `references/company-skills.md` in the agent
skill bundle for the source-type table.

`skills check`, `skills update`, `skills audit`, and `skills reset` are the
maintenance loop for catalog-installed skills:

- `check` reports whether each skill's installed bytes match its pinned origin
  (`hasUpdate`, `installedHash`, `originHash`, `updateHoldReason`,
  `auditVerdict`).
- `update` installs the pinned update through the existing install-update API.
  `--all` checks every company skill and updates only those with
  `hasUpdate=true`. `--force` discards local-modification or soft-audit holds;
  hard-stop audit findings still block the update.
- `audit` re-scans installed bytes and reports findings without executing
  anything.
- `reset` reinstalls a catalog-managed skill from its pinned origin, discarding
  local edits. Prompts in a TTY; requires `--yes` for non-interactive use.

### Agent attach

```sh
pnpm agentinx skills agent list <agent-id-or-shortname> --company-id <company-id>
pnpm agentinx skills agent sync <agent-id-or-shortname> --skill <skill-id-or-key-or-slug> [--skill <skill-id-or-key-or-slug>...] --company-id <company-id>
pnpm agentinx skills agent clear <agent-id-or-shortname> --yes --company-id <company-id>
```

`skills agent sync` replaces the agent's non-required desired skill set (it is
not additive) and returns the resulting adapter `AgentSkillSnapshot`.
`skills agent clear` sends an empty desired list. Required agentinx skills are
still enforced by the server in both cases.

### Notes

- Skill references accept company skill `id`, canonical `key`, or unique
  `slug`; catalog references accept catalog `id`, `key`, or unique `slug`.
- `skills file` prints raw file content in human mode so it can be piped.
- `skills create --body-file -` reads the skill markdown body from stdin.
- `skills remove`, `skills reset`, and `skills agent clear` prompt in a TTY and
  require `--yes` in non-interactive use.
- `--json` prints the raw API result for each command.

## Teams Commands

`agentinx teams` works with the app-shipped team catalog in
`@agentinx/teams-catalog`. Browse, search, inspect, and file reads do not
change company state. `preview` runs the company import planner, and `install`
imports the catalog team into an existing company.

```sh
pnpm agentinx teams browse [--kind bundled|optional] [--category <slug>] [--query <text>]
pnpm agentinx teams search "<text>" [--kind bundled|optional] [--category <slug>]
pnpm agentinx teams inspect <catalog-id-or-key-or-slug> [--file TEAM.md]
pnpm agentinx teams preview <catalog-id-or-key-or-slug> --company-id <company-id>
pnpm agentinx teams install <catalog-id-or-key-or-slug> --company-id <company-id>
```

Preview/install options:

- Under agent authentication, use `agentinx company list --json`,
  `agentinx company current --json`, or `AGENTINX_COMPANY_ID` to select the
  target company. `company list` falls back to the scoped current company when
  board-wide listing is forbidden. `teams install` creates agents and therefore
  requires board authentication, an `agents:create` grant, or an agent with
  explicit `canCreateAgents` permission.
- `--request-approval-on-forbidden` turns a 403 install denial into a linked
  board approval request instead of a raw failed command; use
  `--approval-issue-id <id>` to attach it to a specific issue. During agentinx
  task runs with `AGENTINX_TASK_ID` set, this fallback is automatic so
  agent-run walkthroughs leave a pending approval path instead of a raw 403.
- `--target-manager-agent-id <id>` or `--target-manager-slug <slug>` reparents
  catalog root agents under an existing manager.
- `--agent <slug>` and `--selected-file <path>` narrow the import.
- `--collision-strategy rename|skip|replace` controls name/key collisions.
- `--allow-external-sources`, `--allow-unpinned-optional-sources`, and
  `--allow-local-path-sources` explicitly opt into higher-trust source policy.
  Local-path sources are development-only and stay blocked unless that flag is
  passed.

## Secrets Commands

```sh
pnpm agentinx secrets list --company-id <company-id>
pnpm agentinx secrets declarations --company-id <company-id> [--include agents,projects] [--kind secret]
pnpm agentinx secrets create --company-id <company-id> --name anthropic-api-key --value-env ANTHROPIC_API_KEY
pnpm agentinx secrets link --company-id <company-id> --name prod-stripe-key --provider aws_secrets_manager --external-ref <provider-ref>
pnpm agentinx secrets doctor --company-id <company-id>
pnpm agentinx secrets provider-configs --company-id <company-id>
pnpm agentinx secrets provider-config:create --company-id <company-id> --payload-json '{...}'
pnpm agentinx secrets provider-config:discovery-preview --company-id <company-id> --payload-json '{...}'
pnpm agentinx secrets provider-config:get <config-id>
pnpm agentinx secrets provider-config:update <config-id> --payload-json '{...}'
pnpm agentinx secrets provider-config:default <config-id>
pnpm agentinx secrets provider-config:health <config-id>
pnpm agentinx secrets provider-config:delete <config-id>
pnpm agentinx secrets remote-import:preview --company-id <company-id> --payload-json '{...}'
pnpm agentinx secrets remote-import --company-id <company-id> --payload-json '{...}'
pnpm agentinx secrets migrate-inline-env --company-id <company-id> [--apply]
```

Secret listing and declarations never print secret values. `create` accepts
`--value-env` so shell history does not capture the value. `link` records
provider-owned references without copying the secret value into agentinx.
For AWS-backed secrets, `secrets doctor` reports missing non-secret provider
env and the expected AWS SDK runtime credential source; do not store AWS
bootstrap credentials in agentinx secrets.

Per-company provider vaults (multiple vault instances per provider, default
vault selection, coming-soon GCP/Vault) can be configured from the board UI under
`Company Settings → Secrets → Provider vaults` or through the provider-config CLI
commands above. See the
[secrets deploy guide](../docs/deploy/secrets.md#provider-vaults) and
[API reference](../docs/api/secrets.md#provider-vaults) for the contract.

## Approval Commands

```sh
pnpm agentinx approval list --company-id <company-id> [--status pending]
pnpm agentinx approval get <approval-id>
pnpm agentinx approval create --company-id <company-id> --type hire_agent --payload '{"name":"..."}' [--issue-ids <id1,id2>]
pnpm agentinx approval approve <approval-id> [--decision-note "..."]
pnpm agentinx approval reject <approval-id> [--decision-note "..."]
pnpm agentinx approval request-revision <approval-id> [--decision-note "..."]
pnpm agentinx approval resubmit <approval-id> [--payload '{"...":"..."}']
pnpm agentinx approval comment <approval-id> --body "..."
```

## Activity Commands

```sh
pnpm agentinx activity list --company-id <company-id> [--agent-id <agent-id>] [--entity-type issue] [--entity-id <id>]
pnpm agentinx activity create --company-id <company-id> --payload-json '{...}'
pnpm agentinx activity issue <issue-id>
```

## Dashboard Commands

```sh
pnpm agentinx dashboard get --company-id <company-id>
```

## Org And Agent Config Commands

```sh
pnpm agentinx whoami
pnpm agentinx openapi
pnpm agentinx org get --company-id <company-id>
pnpm agentinx org svg --company-id <company-id> [--out org.svg]
pnpm agentinx org png --company-id <company-id> [--out org.png]
pnpm agentinx agent-config list --company-id <company-id>
```

## Access, Profile, And Instance Commands

```sh
pnpm agentinx profile session
pnpm agentinx profile get
pnpm agentinx profile update --payload-json '{...}'
pnpm agentinx profile company-user <user-slug> --company-id <company-id>
pnpm agentinx invite list --company-id <company-id>
pnpm agentinx invite create --company-id <company-id> --payload-json '{...}'
pnpm agentinx invite revoke <invite-id>
pnpm agentinx invite show <token>
pnpm agentinx invite accept <token> [--payload-json '{...}']
pnpm agentinx invite onboarding:text <token>
pnpm agentinx join list --company-id <company-id> [--status pending_approval]
pnpm agentinx join approve <request-id> --company-id <company-id>
pnpm agentinx join reject <request-id> --company-id <company-id>
pnpm agentinx join claim-key <request-id> --claim-secret <secret>
pnpm agentinx member list --company-id <company-id>
pnpm agentinx member update <member-id> --company-id <company-id> --payload-json '{...}'
pnpm agentinx member role-and-grants <member-id> --company-id <company-id> --payload-json '{...}'
pnpm agentinx member permissions <member-id> --company-id <company-id> --payload-json '{...}'
pnpm agentinx member archive <member-id> --company-id <company-id> [--payload-json '{...}']
pnpm agentinx admin user list [--query <text>]
pnpm agentinx admin user promote <user-id>
pnpm agentinx admin user demote <user-id>
pnpm agentinx admin user company-access <user-id>
pnpm agentinx admin user company-access:update <user-id> --payload-json '{...}'
```

CLI auth challenge endpoints are also exposed for tooling that needs the raw challenge lifecycle:

```sh
pnpm agentinx auth challenge create --payload-json '{...}'
AGENTINX_CHALLENGE_SECRET=<challenge-secret> pnpm agentinx auth challenge get <challenge-id> --token-env AGENTINX_CHALLENGE_SECRET
AGENTINX_CHALLENGE_SECRET=<challenge-secret> pnpm agentinx auth challenge approve <challenge-id> --token-env AGENTINX_CHALLENGE_SECRET
AGENTINX_CHALLENGE_SECRET=<challenge-secret> pnpm agentinx auth challenge cancel <challenge-id> --token-env AGENTINX_CHALLENGE_SECRET
pnpm agentinx auth revoke-current
```

`--token <challenge-secret>` is still supported for compatibility, but `--token-env` avoids putting challenge secrets in shell history or process arguments.

```sh
pnpm agentinx instance scheduler-heartbeats
pnpm agentinx instance settings:general
pnpm agentinx instance settings:general:update --payload-json '{...}'
pnpm agentinx instance settings:experimental
pnpm agentinx instance settings:experimental:update --payload-json '{...}'
pnpm agentinx instance database-backup
pnpm agentinx sidebar preferences
pnpm agentinx sidebar preferences:update --payload-json '{...}'
pnpm agentinx sidebar project-preferences --company-id <company-id>
pnpm agentinx sidebar project-preferences:update --company-id <company-id> --payload-json '{...}'
pnpm agentinx sidebar badges --company-id <company-id>
pnpm agentinx inbox dismissals --company-id <company-id>
pnpm agentinx inbox dismiss --company-id <company-id> --payload-json '{"itemKey":"run:<run-id>"}'
pnpm agentinx board-claim show <token>
pnpm agentinx board-claim claim <token> [--payload-json '{...}']
pnpm agentinx openclaw invite-prompt --company-id <company-id> --payload-json '{...}'
pnpm agentinx available-skill list
pnpm agentinx available-skill index
pnpm agentinx available-skill get <skill-name>
pnpm agentinx llm agent-configuration
pnpm agentinx llm agent-configuration:adapter <adapter-type>
pnpm agentinx llm agent-icons
```

## Adapter, Asset, And Skill Commands

```sh
pnpm agentinx adapter list
pnpm agentinx adapter install --payload-json '{"packageName":"@scope/adapter","version":"1.2.3"}'
pnpm agentinx adapter get <adapter-type>
pnpm agentinx adapter update <adapter-type> --payload-json '{"disabled":true}'
pnpm agentinx adapter override <adapter-type> --payload-json '{"paused":true}'
pnpm agentinx adapter reload <adapter-type>
pnpm agentinx adapter reinstall <adapter-type>
pnpm agentinx adapter delete <adapter-type>
pnpm agentinx adapter config-schema <adapter-type>
pnpm agentinx adapter ui-parser <adapter-type>
pnpm agentinx adapter models <adapter-type> --company-id <company-id> [--refresh] [--environment-id <id>]
pnpm agentinx adapter model-profiles <adapter-type> --company-id <company-id>
pnpm agentinx adapter detect-model <adapter-type> --company-id <company-id>
pnpm agentinx adapter test-environment <adapter-type> --company-id <company-id> --payload-json '{...}'
```

```sh
pnpm agentinx asset image:upload --company-id <company-id> --file ./image.png [--namespace docs] [--alt "..."]
pnpm agentinx asset logo:upload --company-id <company-id> --file ./logo.svg
pnpm agentinx asset content <asset-id> --out ./asset.bin
```

```sh
pnpm agentinx skill list --company-id <company-id>
pnpm agentinx skill get <skill-id> --company-id <company-id>
pnpm agentinx skill file <skill-id> --company-id <company-id> [--path SKILL.md]
pnpm agentinx skill create --company-id <company-id> --payload-json '{...}'
pnpm agentinx skill file:update <skill-id> --company-id <company-id> --payload-json '{...}'
pnpm agentinx skill import --company-id <company-id> --payload-json '{"source":"github:owner/repo/path"}'
pnpm agentinx skill scan-projects --company-id <company-id> --payload-json '{...}'
pnpm agentinx skill update-status <skill-id> --company-id <company-id>
pnpm agentinx skill install-update <skill-id> --company-id <company-id>
pnpm agentinx skill delete <skill-id> --company-id <company-id>
```

## Cost, Finance, And Budget Commands

```sh
pnpm agentinx cost summary --company-id <company-id>
pnpm agentinx cost by-agent --company-id <company-id>
pnpm agentinx cost by-agent-model --company-id <company-id>
pnpm agentinx cost by-provider --company-id <company-id>
pnpm agentinx cost by-biller --company-id <company-id>
pnpm agentinx cost by-project --company-id <company-id>
pnpm agentinx cost window-spend --company-id <company-id>
pnpm agentinx cost quota-windows --company-id <company-id>
pnpm agentinx cost issue <issue-id>
pnpm agentinx cost event:create --company-id <company-id> --payload-json '{...}'
```

```sh
pnpm agentinx finance event:create --company-id <company-id> --payload-json '{...}'
pnpm agentinx finance events --company-id <company-id>
pnpm agentinx finance summary --company-id <company-id>
pnpm agentinx finance by-biller --company-id <company-id>
pnpm agentinx finance by-kind --company-id <company-id>
pnpm agentinx budget overview --company-id <company-id>
pnpm agentinx budget policy:upsert --company-id <company-id> --payload-json '{...}'
pnpm agentinx budget company:update --company-id <company-id> --payload-json '{...}'
pnpm agentinx budget agent:update <agent-id> --payload-json '{...}'
pnpm agentinx budget incident:resolve <incident-id> --company-id <company-id> [--payload-json '{...}']
```

## Workspace And Environment Commands

```sh
pnpm agentinx workspace list --company-id <company-id>
pnpm agentinx workspace get <execution-workspace-id>
pnpm agentinx workspace close-readiness <execution-workspace-id>
pnpm agentinx workspace operations <execution-workspace-id>
pnpm agentinx workspace update <execution-workspace-id> --payload-json '{...}'
pnpm agentinx workspace runtime-service <execution-workspace-id> start --payload-json '{...}'
pnpm agentinx workspace runtime-command <execution-workspace-id> run --payload-json '{...}'
```

```sh
pnpm agentinx environment list --company-id <company-id>
pnpm agentinx environment capabilities --company-id <company-id>
pnpm agentinx environment create --company-id <company-id> --payload-json '{...}'
pnpm agentinx environment get <environment-id>
pnpm agentinx environment leases <environment-id>
pnpm agentinx environment lease <lease-id>
pnpm agentinx environment update <environment-id> --payload-json '{...}'
pnpm agentinx environment delete <environment-id>
pnpm agentinx environment probe <environment-id>
pnpm agentinx environment probe-config --company-id <company-id> --payload-json '{...}'
```

```sh
pnpm agentinx project-workspace list <project-id>
pnpm agentinx project-workspace create <project-id> --payload-json '{...}'
pnpm agentinx project-workspace update <project-id> <workspace-id> --payload-json '{...}'
pnpm agentinx project-workspace delete <project-id> <workspace-id>
pnpm agentinx project-workspace runtime-service <project-id> <workspace-id> restart --payload-json '{...}'
pnpm agentinx project-workspace runtime-command <project-id> <workspace-id> run --payload-json '{...}'
```

## Plugin Commands

Existing plugin lifecycle commands remain available: `plugin init`, `list`, `install`, `uninstall`, `enable`, `disable`, `inspect`, and `examples`.

```sh
pnpm agentinx plugin ui-contributions
pnpm agentinx plugin tools
pnpm agentinx plugin tool:execute --payload-json '{...}'
pnpm agentinx plugin health <plugin-id>
pnpm agentinx plugin logs <plugin-id>
pnpm agentinx plugin upgrade <plugin-id>
pnpm agentinx plugin config <plugin-id>
pnpm agentinx plugin config:set <plugin-id> --payload-json '{"configJson":{...}}'
pnpm agentinx plugin config:test <plugin-id> --payload-json '{"configJson":{...}}'
pnpm agentinx plugin jobs <plugin-id>
pnpm agentinx plugin job:runs <plugin-id> <job-id>
pnpm agentinx plugin job:trigger <plugin-id> <job-id> [--payload-json '{...}']
pnpm agentinx plugin webhook <plugin-id> <endpoint-key> [--payload-json '{...}']
pnpm agentinx plugin dashboard <plugin-id>
pnpm agentinx plugin bridge:data <plugin-id> --payload-json '{...}'
pnpm agentinx plugin bridge:action <plugin-id> --payload-json '{...}'
pnpm agentinx plugin bridge:stream <plugin-id> <channel> [--duration-ms 10000]
pnpm agentinx plugin data <plugin-id> <key> --payload-json '{...}'
pnpm agentinx plugin action <plugin-id> <key> --payload-json '{...}'
pnpm agentinx plugin local-folders <plugin-id> --company-id <company-id>
pnpm agentinx plugin local-folder:status <plugin-id> <folder-key> --company-id <company-id>
pnpm agentinx plugin local-folder:validate <plugin-id> <folder-key> --company-id <company-id> [--payload-json '{...}']
pnpm agentinx plugin local-folder:set <plugin-id> <folder-key> --company-id <company-id> --payload-json '{...}'
```

Feedback traces can be fetched directly by ID when automating export workflows:

```sh
pnpm agentinx feedback trace <trace-id>
pnpm agentinx feedback bundle <trace-id>
```

## Heartbeat Command

`heartbeat run` now also supports context/api-key options and uses the shared client stack:

```sh
pnpm agentinx heartbeat run --agent-id <agent-id> [--api-base http://localhost:3100] [--api-key <token>]
```

## Local Storage Defaults

Local agentinx data lives under the selected instance root. `AGENTINX_HOME` chooses the home directory and `AGENTINX_INSTANCE_ID` chooses the instance.

```text
~/.agentinx/                                     # AGENTINX_HOME
└── instances/
    └── default/                                  # instance root (AGENTINX_INSTANCE_ID)
        ├── config.json                           # runtime config
        ├── .env                                  # instance env file
        ├── db/                                   # embedded PostgreSQL data
        ├── data/
        │   ├── storage/                          # local_disk uploads
        │   └── backups/                          # automatic DB backups
        ├── logs/
        ├── secrets/
        │   └── master.key                        # local_encrypted master key
        ├── workspaces/                           # default agent workspaces
        ├── projects/                             # project execution workspaces
        ├── companies/                            # per-company adapter homes (e.g. codex-home)
        └── codex-home/                           # per-instance codex home (when not company-scoped)
```

Default paths for the canonical install:

- config: `~/.agentinx/instances/default/config.json`
- embedded db: `~/.agentinx/instances/default/db`
- logs: `~/.agentinx/instances/default/logs`
- storage: `~/.agentinx/instances/default/data/storage`
- secrets key: `~/.agentinx/instances/default/secrets/master.key`

Override base home or instance with env vars:

```sh
AGENTINX_HOME=/custom/home AGENTINX_INSTANCE_ID=dev pnpm agentinx run
```

## Storage Configuration

Configure storage provider and settings:

```sh
pnpm agentinx configure --section storage
```

Supported providers:

- `local_disk` (default; local single-user installs)
- `s3` (S3-compatible object storage)
