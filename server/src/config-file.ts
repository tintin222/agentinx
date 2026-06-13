import fs from "node:fs";
import { agentinxConfigSchema, type AgentinxConfig } from "@agentinx/shared";
import { resolveAgentinxConfigPath } from "./paths.js";

export function readConfigFile(): AgentinxConfig | null {
  const configPath = resolveAgentinxConfigPath();

  if (!fs.existsSync(configPath)) return null;

  try {
    const raw = JSON.parse(fs.readFileSync(configPath, "utf-8"));
    return agentinxConfigSchema.parse(raw);
  } catch {
    return null;
  }
}
