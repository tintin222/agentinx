import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  listCursorSkills,
  syncCursorSkills,
} from "@agentinx/adapter-cursor-local/server";

async function makeTempDir(prefix: string): Promise<string> {
  return fs.mkdtemp(path.join(os.tmpdir(), prefix));
}

async function createSkillDir(root: string, name: string) {
  const skillDir = path.join(root, name);
  await fs.mkdir(skillDir, { recursive: true });
  await fs.writeFile(path.join(skillDir, "SKILL.md"), `---\nname: ${name}\n---\n`, "utf8");
  return skillDir;
}

describe("cursor local skill sync", () => {
  const agentinxKey = "infinics-labs/agentinx/agentinx";
  const cleanupDirs = new Set<string>();

  afterEach(async () => {
    await Promise.all(Array.from(cleanupDirs).map((dir) => fs.rm(dir, { recursive: true, force: true })));
    cleanupDirs.clear();
  });

  it("reports configured agentinx skills and installs them into the Cursor skills home", async () => {
    const home = await makeTempDir("agentinx-cursor-skill-sync-");
    cleanupDirs.add(home);

    const ctx = {
      agentId: "agent-1",
      companyId: "company-1",
      adapterType: "cursor",
      config: {
        env: {
          HOME: home,
        },
        agentinxSkillSync: {
          desiredSkills: [agentinxKey],
        },
      },
    } as const;

    const before = await listCursorSkills(ctx);
    expect(before.mode).toBe("persistent");
    expect(before.desiredSkills).toContain(agentinxKey);
    expect(before.entries.find((entry) => entry.key === agentinxKey)?.required).toBe(true);
    expect(before.entries.find((entry) => entry.key === agentinxKey)?.state).toBe("missing");

    const after = await syncCursorSkills(ctx, [agentinxKey]);
    expect(after.entries.find((entry) => entry.key === agentinxKey)?.state).toBe("installed");
    expect((await fs.lstat(path.join(home, ".cursor", "skills", "agentinx"))).isSymbolicLink()).toBe(true);
  });

  it("recognizes company-library runtime skills supplied outside the bundled agentinx directory", async () => {
    const home = await makeTempDir("agentinx-cursor-runtime-skills-home-");
    const runtimeSkills = await makeTempDir("agentinx-cursor-runtime-skills-src-");
    cleanupDirs.add(home);
    cleanupDirs.add(runtimeSkills);

    const agentinxDir = await createSkillDir(runtimeSkills, "agentinx");
    const asciiHeartDir = await createSkillDir(runtimeSkills, "ascii-heart");

    const ctx = {
      agentId: "agent-3",
      companyId: "company-1",
      adapterType: "cursor",
      config: {
        env: {
          HOME: home,
        },
        agentinxRuntimeSkills: [
          {
            key: "agentinx",
            runtimeName: "agentinx",
            source: agentinxDir,
            required: true,
            requiredReason: "Bundled agentinx skills are always available for local adapters.",
          },
          {
            key: "ascii-heart",
            runtimeName: "ascii-heart",
            source: asciiHeartDir,
          },
        ],
        agentinxSkillSync: {
          desiredSkills: ["ascii-heart"],
        },
      },
    } as const;

    const before = await listCursorSkills(ctx);
    expect(before.warnings).toEqual([]);
    expect(before.desiredSkills).toEqual(["agentinx", "ascii-heart"]);
    expect(before.entries.find((entry) => entry.key === "ascii-heart")?.state).toBe("missing");

    const after = await syncCursorSkills(ctx, ["ascii-heart"]);
    expect(after.warnings).toEqual([]);
    expect(after.entries.find((entry) => entry.key === "ascii-heart")?.state).toBe("installed");
    expect((await fs.lstat(path.join(home, ".cursor", "skills", "ascii-heart"))).isSymbolicLink()).toBe(true);
  });

  it("keeps required bundled agentinx skills installed even when the desired set is emptied", async () => {
    const home = await makeTempDir("agentinx-cursor-skill-prune-");
    cleanupDirs.add(home);

    const configuredCtx = {
      agentId: "agent-2",
      companyId: "company-1",
      adapterType: "cursor",
      config: {
        env: {
          HOME: home,
        },
        agentinxSkillSync: {
          desiredSkills: [agentinxKey],
        },
      },
    } as const;

    await syncCursorSkills(configuredCtx, [agentinxKey]);

    const clearedCtx = {
      ...configuredCtx,
      config: {
        env: {
          HOME: home,
        },
        agentinxSkillSync: {
          desiredSkills: [],
        },
      },
    } as const;

    const after = await syncCursorSkills(clearedCtx, []);
    expect(after.desiredSkills).toContain(agentinxKey);
    expect(after.entries.find((entry) => entry.key === agentinxKey)?.state).toBe("installed");
    expect((await fs.lstat(path.join(home, ".cursor", "skills", "agentinx"))).isSymbolicLink()).toBe(true);
  });
});
