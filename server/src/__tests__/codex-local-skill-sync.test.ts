import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  listCodexSkills,
  syncCodexSkills,
} from "@agentinx/adapter-codex-local/server";

async function makeTempDir(prefix: string): Promise<string> {
  return fs.mkdtemp(path.join(os.tmpdir(), prefix));
}

describe("codex local skill sync", () => {
  const agentinxKey = "infinics-labs/agentinx/agentinx";
  const createAgentKey = "infinics-labs/agentinx/agentinx-create-agent";
  const cleanupDirs = new Set<string>();

  afterEach(async () => {
    await Promise.all(Array.from(cleanupDirs).map((dir) => fs.rm(dir, { recursive: true, force: true })));
    cleanupDirs.clear();
  });

  it("reports configured agentinx skills for workspace injection on the next run", async () => {
    const codexHome = await makeTempDir("agentinx-codex-skill-sync-");
    cleanupDirs.add(codexHome);

    const ctx = {
      agentId: "agent-1",
      companyId: "company-1",
      adapterType: "codex_local",
      config: {
        env: {
          CODEX_HOME: codexHome,
        },
        agentinxSkillSync: {
          desiredSkills: [agentinxKey],
        },
      },
    } as const;

    const before = await listCodexSkills(ctx);
    expect(before.mode).toBe("ephemeral");
    expect(before.desiredSkills).toContain(agentinxKey);
    expect(before.desiredSkills).toContain(createAgentKey);
    expect(before.entries.find((entry) => entry.key === agentinxKey)?.required).toBe(true);
    expect(before.entries.find((entry) => entry.key === agentinxKey)?.state).toBe("configured");
    expect(before.entries.find((entry) => entry.key === createAgentKey)?.required).toBe(true);
    expect(before.entries.find((entry) => entry.key === createAgentKey)?.state).toBe("configured");
    expect(before.entries.find((entry) => entry.key === agentinxKey)?.detail).toContain("CODEX_HOME/skills/");
  });

  it("does not persist agentinx skills into CODEX_HOME during sync", async () => {
    const codexHome = await makeTempDir("agentinx-codex-skill-prune-");
    cleanupDirs.add(codexHome);

    const configuredCtx = {
      agentId: "agent-2",
      companyId: "company-1",
      adapterType: "codex_local",
      config: {
        env: {
          CODEX_HOME: codexHome,
        },
        agentinxSkillSync: {
          desiredSkills: [agentinxKey],
        },
      },
    } as const;

    const after = await syncCodexSkills(configuredCtx, [agentinxKey]);
    expect(after.mode).toBe("ephemeral");
    expect(after.entries.find((entry) => entry.key === agentinxKey)?.state).toBe("configured");
    await expect(fs.lstat(path.join(codexHome, "skills", "agentinx"))).rejects.toMatchObject({
      code: "ENOENT",
    });
  });

  it("keeps required bundled agentinx skills configured even when the desired set is emptied", async () => {
    const codexHome = await makeTempDir("agentinx-codex-skill-required-");
    cleanupDirs.add(codexHome);

    const configuredCtx = {
      agentId: "agent-2",
      companyId: "company-1",
      adapterType: "codex_local",
      config: {
        env: {
          CODEX_HOME: codexHome,
        },
        agentinxSkillSync: {
          desiredSkills: [],
        },
      },
    } as const;

    const after = await syncCodexSkills(configuredCtx, []);
    expect(after.desiredSkills).toContain(agentinxKey);
    expect(after.desiredSkills).toContain(createAgentKey);
    expect(after.entries.find((entry) => entry.key === agentinxKey)?.state).toBe("configured");
    expect(after.entries.find((entry) => entry.key === createAgentKey)?.state).toBe("configured");
  });

  it("normalizes legacy flat agentinx skill refs before reporting configured state", async () => {
    const codexHome = await makeTempDir("agentinx-codex-legacy-skill-sync-");
    cleanupDirs.add(codexHome);

    const snapshot = await listCodexSkills({
      agentId: "agent-3",
      companyId: "company-1",
      adapterType: "codex_local",
      config: {
        env: {
          CODEX_HOME: codexHome,
        },
        agentinxSkillSync: {
          desiredSkills: ["agentinx"],
        },
      },
    });

    expect(snapshot.warnings).toEqual([]);
    expect(snapshot.desiredSkills).toContain(agentinxKey);
    expect(snapshot.desiredSkills).not.toContain("agentinx");
    expect(snapshot.entries.find((entry) => entry.key === agentinxKey)?.state).toBe("configured");
    expect(snapshot.entries.find((entry) => entry.key === "agentinx")).toBeUndefined();
  });
});
