import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  bootstrapDevRunnerWorktreeEnv,
  isLinkedGitWorktreeCheckout,
  resolveWorktreeEnvFilePath,
} from "../dev-runner-worktree.ts";

const tempRoots = new Set<string>();

afterEach(() => {
  for (const root of tempRoots) {
    fs.rmSync(root, { recursive: true, force: true });
  }
  tempRoots.clear();
});

function createTempRoot(prefix: string): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  tempRoots.add(root);
  return root;
}

describe("dev-runner worktree env bootstrap", () => {
  it("detects linked git worktrees from .git files", () => {
    const root = createTempRoot("agentinx-dev-runner-worktree-");
    fs.writeFileSync(path.join(root, ".git"), "gitdir: /tmp/agentinx/.git/worktrees/feature\n", "utf8");

    expect(isLinkedGitWorktreeCheckout(root)).toBe(true);
  });

  it("loads repo-local agentinx env for initialized worktrees without overriding explicit env", () => {
    const root = createTempRoot("agentinx-dev-runner-worktree-env-");
    fs.mkdirSync(path.join(root, ".agentinx"), { recursive: true });
    fs.writeFileSync(path.join(root, ".git"), "gitdir: /tmp/agentinx/.git/worktrees/feature\n", "utf8");
    fs.writeFileSync(
      resolveWorktreeEnvFilePath(root),
      [
        "AGENTINX_HOME=/tmp/agentinx-worktrees",
        "AGENTINX_INSTANCE_ID=feature-worktree",
        "AGENTINX_IN_WORKTREE=true",
        "AGENTINX_WORKTREE_NAME=feature-worktree",
        "AGENTINX_OPTIONAL= # comment-only value",
        "",
      ].join("\n"),
      "utf8",
    );

    const env: NodeJS.ProcessEnv = {
      AGENTINX_INSTANCE_ID: "already-set",
    };
    const result = bootstrapDevRunnerWorktreeEnv(root, env);

    expect(result).toEqual({
      envPath: resolveWorktreeEnvFilePath(root),
      missingEnv: false,
    });
    expect(env.AGENTINX_HOME).toBe("/tmp/agentinx-worktrees");
    expect(env.AGENTINX_INSTANCE_ID).toBe("already-set");
    expect(env.AGENTINX_IN_WORKTREE).toBe("true");
    expect(env.AGENTINX_OPTIONAL).toBe("");
  });

  it("repairs stale migrated config paths before loading worktree env", () => {
    const root = createTempRoot("agentinx-dev-runner-worktree-migrated-env-");
    const localConfigPath = path.join(root, ".agentinx", "config.json");
    const worktreesDir = path.join(root, ".agentinx-worktrees");
    fs.mkdirSync(path.dirname(localConfigPath), { recursive: true });
    fs.writeFileSync(path.join(root, ".git"), "gitdir: /tmp/agentinx/.git/worktrees/feature\n", "utf8");
    fs.writeFileSync(localConfigPath, "{}\n", "utf8");
    fs.writeFileSync(
      resolveWorktreeEnvFilePath(root),
      [
        "AGENTINX_HOME=/old/home/.agentinx-worktrees",
        "AGENTINX_INSTANCE_ID=feature-worktree",
        "AGENTINX_CONFIG=/old/home/agentinx/.agentinx/worktrees/feature/.agentinx/config.json",
        "AGENTINX_CONTEXT=/old/home/.agentinx-worktrees/context.json",
        "AGENTINX_IN_WORKTREE=true",
        "AGENTINX_WORKTREE_NAME=feature-worktree",
        "",
      ].join("\n"),
      "utf8",
    );

    const env: NodeJS.ProcessEnv = {
      AGENTINX_WORKTREES_DIR: worktreesDir,
    };
    const result = bootstrapDevRunnerWorktreeEnv(root, env);

    expect(result).toEqual({
      envPath: resolveWorktreeEnvFilePath(root),
      missingEnv: false,
    });
    expect(env.AGENTINX_HOME).toBe(worktreesDir);
    expect(env.AGENTINX_CONFIG).toBe(localConfigPath);
    expect(env.AGENTINX_CONTEXT).toBe(path.join(worktreesDir, "context.json"));
    expect(env.AGENTINX_INSTANCE_ID).toBe("feature-worktree");
  });

  it("reports uninitialized linked worktrees so dev runner can fail fast", () => {
    const root = createTempRoot("agentinx-dev-runner-worktree-missing-");
    fs.writeFileSync(path.join(root, ".git"), "gitdir: /tmp/agentinx/.git/worktrees/feature\n", "utf8");

    expect(bootstrapDevRunnerWorktreeEnv(root, {})).toEqual({
      envPath: resolveWorktreeEnvFilePath(root),
      missingEnv: true,
    });
  });
});
