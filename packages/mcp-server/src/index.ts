import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { AgentinxApiClient } from "./client.js";
import { readConfigFromEnv, type AgentinxMcpConfig } from "./config.js";
import { createToolDefinitions } from "./tools.js";

export function createAgentinxMcpServer(config: AgentinxMcpConfig = readConfigFromEnv()) {
  const server = new McpServer({
    name: "agentinx",
    version: "0.1.0",
  });

  const client = new AgentinxApiClient(config);
  const tools = createToolDefinitions(client);
  for (const tool of tools) {
    server.tool(tool.name, tool.description, tool.schema.shape, tool.execute);
  }

  return {
    server,
    tools,
    client,
  };
}

export async function runServer(config: AgentinxMcpConfig = readConfigFromEnv()) {
  const { server } = createAgentinxMcpServer(config);
  const transport = new StdioServerTransport();
  await server.connect(transport);
}
