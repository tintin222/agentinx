import os from "node:os";
import path from "node:path";

export const DEFAULT_AGENTINX_INSTANCE_ID = "default";
export const AGENTINX_CONFIG_BASENAME = "config.json";
export const AGENTINX_ENV_FILENAME = ".env";

const PATH_SEGMENT_RE = /^[a-zA-Z0-9_-]+$/;

export function expandHomePrefix(value: string): string {
  if (value === "~") return os.homedir();
  if (value.startsWith("~/")) return path.resolve(os.homedir(), value.slice(2));
  return value;
}

export function resolveAgentinxHomeDir(homeOverride?: string): string {
  const raw = homeOverride?.trim() || process.env.AGENTINX_HOME?.trim();
  if (raw) return path.resolve(expandHomePrefix(raw));
  return path.resolve(os.homedir(), ".agentinx");
}

export function resolveAgentinxInstanceId(instanceIdOverride?: string): string {
  const raw = instanceIdOverride?.trim() || process.env.AGENTINX_INSTANCE_ID?.trim() || DEFAULT_AGENTINX_INSTANCE_ID;
  if (!PATH_SEGMENT_RE.test(raw)) {
    throw new Error(`Invalid AGENTINX_INSTANCE_ID '${raw}'.`);
  }
  return raw;
}

export function resolveAgentinxInstanceRoot(input: {
  homeDir?: string;
  instanceId?: string;
} = {}): string {
  return path.resolve(resolveAgentinxHomeDir(input.homeDir), "instances", resolveAgentinxInstanceId(input.instanceId));
}

export function resolveAgentinxInstanceConfigPath(input: {
  homeDir?: string;
  instanceId?: string;
} = {}): string {
  return path.resolve(resolveAgentinxInstanceRoot(input), AGENTINX_CONFIG_BASENAME);
}

export function resolveAgentinxConfigPathForInstance(input: {
  homeDir?: string;
  instanceId?: string;
} = {}): string {
  return resolveAgentinxInstanceConfigPath(input);
}

export function resolveAgentinxEnvPathForConfig(configPath: string): string {
  return path.resolve(path.dirname(configPath), AGENTINX_ENV_FILENAME);
}

export function resolveDefaultEmbeddedPostgresDir(input: {
  homeDir?: string;
  instanceId?: string;
} = {}): string {
  return path.resolve(resolveAgentinxInstanceRoot(input), "db");
}

export function resolveDefaultLogsDir(input: {
  homeDir?: string;
  instanceId?: string;
} = {}): string {
  return path.resolve(resolveAgentinxInstanceRoot(input), "logs");
}

export function resolveDefaultSecretsKeyFilePath(input: {
  homeDir?: string;
  instanceId?: string;
} = {}): string {
  return path.resolve(resolveAgentinxInstanceRoot(input), "secrets", "master.key");
}

export function resolveDefaultStorageDir(input: {
  homeDir?: string;
  instanceId?: string;
} = {}): string {
  return path.resolve(resolveAgentinxInstanceRoot(input), "data", "storage");
}

export function resolveDefaultBackupDir(input: {
  homeDir?: string;
  instanceId?: string;
} = {}): string {
  return path.resolve(resolveAgentinxInstanceRoot(input), "data", "backups");
}

export function resolveHomeAwarePath(value: string): string {
  return path.resolve(expandHomePrefix(value));
}
