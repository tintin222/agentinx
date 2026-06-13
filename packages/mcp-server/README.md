# agentinx MCP Server

Model Context Protocol server for agentinx.

This package is a thin MCP wrapper over the existing agentinx REST API. It does
not talk to the database directly and it does not reimplement business logic.

## Authentication

The server reads its configuration from environment variables:

- `AGENTINX_API_URL` - agentinx base URL, for example `http://localhost:3100`
- `AGENTINX_API_KEY` - bearer token used for `/api` requests
- `AGENTINX_COMPANY_ID` - optional default company for company-scoped tools
- `AGENTINX_AGENT_ID` - optional default agent for checkout helpers
- `AGENTINX_RUN_ID` - optional run id forwarded on mutating requests

## Usage

```sh
npx -y @agentinx/mcp-server
```

Or locally in this repo:

```sh
pnpm --filter @agentinx/mcp-server build
node packages/mcp-server/dist/stdio.js
```

## Tool Surface

Read tools:

- `agentinxMe`
- `agentinxInboxLite`
- `agentinxListAgents`
- `agentinxGetAgent`
- `agentinxListIssues`
- `agentinxGetIssue`
- `agentinxGetHeartbeatContext`
- `agentinxListComments`
- `agentinxGetComment`
- `agentinxListIssueApprovals`
- `agentinxListDocuments`
- `agentinxGetDocument`
- `agentinxListDocumentRevisions`
- `agentinxListProjects`
- `agentinxGetProject`
- `agentinxGetIssueWorkspaceRuntime`
- `agentinxWaitForIssueWorkspaceService`
- `agentinxListGoals`
- `agentinxGetGoal`
- `agentinxListApprovals`
- `agentinxGetApproval`
- `agentinxGetApprovalIssues`
- `agentinxListApprovalComments`

Write tools:

- `agentinxCreateIssue`
- `agentinxUpdateIssue`
- `agentinxCheckoutIssue`
- `agentinxReleaseIssue`
- `agentinxAddComment`
- `agentinxSuggestTasks`
- `agentinxAskUserQuestions`
- `agentinxRequestConfirmation`
- `agentinxUpsertIssueDocument`
- `agentinxRestoreIssueDocumentRevision`
- `agentinxControlIssueWorkspaceServices`
- `agentinxCreateApproval`
- `agentinxLinkIssueApproval`
- `agentinxUnlinkIssueApproval`
- `agentinxApprovalDecision`
- `agentinxAddApprovalComment`

Escape hatch:

- `agentinxApiRequest`

`agentinxApiRequest` is limited to paths under `/api` and JSON bodies. It is
meant for endpoints that do not yet have a dedicated MCP tool.
