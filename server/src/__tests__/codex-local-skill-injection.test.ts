import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { ensureCodexSkillsInjected } from "@agentinx/adapter-codex-local/server";

async function makeTempDir(prefix: string): Promise<string> {
  return fs.mkdtemp(path.join(os.tmpdir(), prefix));
}

async function createAgentinxRepoSkill(root: string, skillName: string) {
  await fs.mkdir(path.join(root, "server"), { recursive: true });
  await fs.mkdir(path.join(root, "packages", "adapter-utils"), { recursive: true });
  await fs.mkdir(path.join(root, "skills", skillName), { recursive: true });
  await fs.writeFile(path.join(root, "pnpm-workspace.yaml"), "packages:\n  - packages/*\n", "utf8");
  await fs.writeFile(path.join(root, "package.json"), '{"name":"agentinx"}\n', "utf8");
  await fs.writeFile(
    path.join(root, "skills", skillName, "SKILL.md"),
    `---\nname: ${skillName}\n---\n`,
    "utf8",
  );
}

async function createCustomSkill(root: string, skillName: string) {
  await fs.mkdir(path.join(root, "custom", skillName), { recursive: true });
  await fs.writeFile(
    path.join(root, "custom", skillName, "SKILL.md"),
    `---\nname: ${skillName}\n---\n`,
    "utf8",
  );
}

describe("codex local adapter skill injection", () => {
  const agentinxKey = "infinics-labs/agentinx/agentinx";
  const createAgentKey = "infinics-labs/agentinx/agentinx-create-agent";
  const cleanupDirs = new Set<string>();

  afterEach(async () => {
    await Promise.all(Array.from(cleanupDirs).map((dir) => fs.rm(dir, { recursive: true, force: true })));
    cleanupDirs.clear();
  });

  it("repairs a Codex agentinx skill symlink that still points at another live checkout", async () => {
    const currentRepo = await makeTempDir("agentinx-codex-current-");
    const oldRepo = await makeTempDir("agentinx-codex-old-");
    const skillsHome = await makeTempDir("agentinx-codex-home-");
    cleanupDirs.add(currentRepo);
    cleanupDirs.add(oldRepo);
    cleanupDirs.add(skillsHome);

    await createAgentinxRepoSkill(currentRepo, "agentinx");
    await createAgentinxRepoSkill(currentRepo, "agentinx-create-agent");
    await createAgentinxRepoSkill(oldRepo, "agentinx");
    await fs.symlink(path.join(oldRepo, "skills", "agentinx"), path.join(skillsHome, "agentinx"));

    const logs: Array<{ stream: "stdout" | "stderr"; chunk: string }> = [];
    await ensureCodexSkillsInjected(
      async (stream, chunk) => {
        logs.push({ stream, chunk });
      },
      {
        skillsHome,
        skillsEntries: [
          {
            key: agentinxKey,
            runtimeName: "agentinx",
            source: path.join(currentRepo, "skills", "agentinx"),
          },
          {
            key: createAgentKey,
            runtimeName: "agentinx-create-agent",
            source: path.join(currentRepo, "skills", "agentinx-create-agent"),
          },
        ],
      },
    );

    expect(await fs.realpath(path.join(skillsHome, "agentinx"))).toBe(
      await fs.realpath(path.join(currentRepo, "skills", "agentinx")),
    );
    expect(await fs.realpath(path.join(skillsHome, "agentinx-create-agent"))).toBe(
      await fs.realpath(path.join(currentRepo, "skills", "agentinx-create-agent")),
    );
    expect(logs).toContainEqual(
      expect.objectContaining({
        stream: "stdout",
        chunk: expect.stringContaining('Repaired Codex skill "agentinx"'),
      }),
    );
    expect(logs).toContainEqual(
      expect.objectContaining({
        stream: "stdout",
        chunk: expect.stringContaining('Injected Codex skill "agentinx-create-agent"'),
      }),
    );
  });

  it("preserves a custom Codex skill symlink outside agentinx repo checkouts", async () => {
    const currentRepo = await makeTempDir("agentinx-codex-current-");
    const customRoot = await makeTempDir("agentinx-codex-custom-");
    const skillsHome = await makeTempDir("agentinx-codex-home-");
    cleanupDirs.add(currentRepo);
    cleanupDirs.add(customRoot);
    cleanupDirs.add(skillsHome);

    await createAgentinxRepoSkill(currentRepo, "agentinx");
    await createCustomSkill(customRoot, "agentinx");
    await fs.symlink(path.join(customRoot, "custom", "agentinx"), path.join(skillsHome, "agentinx"));

    await ensureCodexSkillsInjected(async () => {}, {
      skillsHome,
      skillsEntries: [{
        key: agentinxKey,
        runtimeName: "agentinx",
        source: path.join(currentRepo, "skills", "agentinx"),
      }],
    });

    expect(await fs.realpath(path.join(skillsHome, "agentinx"))).toBe(
      await fs.realpath(path.join(customRoot, "custom", "agentinx")),
    );
  });

  it("prunes broken symlinks for unavailable agentinx repo skills before Codex starts", async () => {
    const currentRepo = await makeTempDir("agentinx-codex-current-");
    const oldRepo = await makeTempDir("agentinx-codex-old-");
    const skillsHome = await makeTempDir("agentinx-codex-home-");
    cleanupDirs.add(currentRepo);
    cleanupDirs.add(oldRepo);
    cleanupDirs.add(skillsHome);

    await createAgentinxRepoSkill(currentRepo, "agentinx");
    await createAgentinxRepoSkill(oldRepo, "agent-browser");
    const staleTarget = path.join(oldRepo, "skills", "agent-browser");
    await fs.symlink(staleTarget, path.join(skillsHome, "agent-browser"));
    await fs.rm(staleTarget, { recursive: true, force: true });

    const logs: Array<{ stream: "stdout" | "stderr"; chunk: string }> = [];
    await ensureCodexSkillsInjected(
      async (stream, chunk) => {
        logs.push({ stream, chunk });
      },
      {
        skillsHome,
        skillsEntries: [{
          key: agentinxKey,
          runtimeName: "agentinx",
          source: path.join(currentRepo, "skills", "agentinx"),
        }],
      },
    );

    await expect(fs.lstat(path.join(skillsHome, "agent-browser"))).rejects.toMatchObject({
      code: "ENOENT",
    });
    expect(logs).toContainEqual(
      expect.objectContaining({
        stream: "stdout",
        chunk: expect.stringContaining('Removed stale Codex skill "agent-browser"'),
      }),
    );
  });

  it("preserves other live agentinx skill symlinks in the shared workspace skill directory", async () => {
    const currentRepo = await makeTempDir("agentinx-codex-current-");
    const skillsHome = await makeTempDir("agentinx-codex-home-");
    cleanupDirs.add(currentRepo);
    cleanupDirs.add(skillsHome);

    await createAgentinxRepoSkill(currentRepo, "agentinx");
    await createAgentinxRepoSkill(currentRepo, "agent-browser");
    await fs.symlink(
      path.join(currentRepo, "skills", "agent-browser"),
      path.join(skillsHome, "agent-browser"),
    );

    await ensureCodexSkillsInjected(async () => {}, {
      skillsHome,
      skillsEntries: [{
        key: agentinxKey,
        runtimeName: "agentinx",
        source: path.join(currentRepo, "skills", "agentinx"),
      }],
    });

    expect((await fs.lstat(path.join(skillsHome, "agentinx"))).isSymbolicLink()).toBe(true);
    expect((await fs.lstat(path.join(skillsHome, "agent-browser"))).isSymbolicLink()).toBe(true);
    expect(await fs.realpath(path.join(skillsHome, "agent-browser"))).toBe(
      await fs.realpath(path.join(currentRepo, "skills", "agent-browser")),
    );
  });
});
