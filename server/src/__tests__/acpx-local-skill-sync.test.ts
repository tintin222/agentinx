import { describe, expect, it } from "vitest";
import {
  listAcpxSkills,
  syncAcpxSkills,
} from "@agentinx/adapter-acpx-local/server";

describe("acpx local skill sync", () => {
  const agentinxKey = "infinics-labs/agentinx/agentinx";
  const createAgentKey = "infinics-labs/agentinx/agentinx-create-agent";

  it("reports ACPX Claude skills as supported runtime-mounted state", async () => {
    const snapshot = await listAcpxSkills({
      agentId: "agent-1",
      companyId: "company-1",
      adapterType: "acpx_local",
      config: {
        agent: "claude",
        agentinxSkillSync: {
          desiredSkills: [agentinxKey],
        },
      },
    });

    expect(snapshot.adapterType).toBe("acpx_local");
    expect(snapshot.supported).toBe(true);
    expect(snapshot.mode).toBe("ephemeral");
    expect(snapshot.desiredSkills).toContain(agentinxKey);
    expect(snapshot.desiredSkills).toContain(createAgentKey);
    expect(snapshot.entries.find((entry) => entry.key === agentinxKey)?.state).toBe("configured");
    expect(snapshot.entries.find((entry) => entry.key === agentinxKey)?.detail).toContain("ACPX Claude session");
    expect(snapshot.warnings).toEqual([]);
  });

  it("reports ACPX Codex skills with Codex home runtime detail", async () => {
    const snapshot = await syncAcpxSkills({
      agentId: "agent-2",
      companyId: "company-1",
      adapterType: "acpx_local",
      config: {
        agent: "codex",
        agentinxSkillSync: {
          desiredSkills: ["agentinx"],
        },
      },
    }, ["agentinx"]);

    expect(snapshot.supported).toBe(true);
    expect(snapshot.mode).toBe("ephemeral");
    expect(snapshot.desiredSkills).toContain(agentinxKey);
    expect(snapshot.desiredSkills).not.toContain("agentinx");
    expect(snapshot.entries.find((entry) => entry.key === agentinxKey)?.state).toBe("configured");
    expect(snapshot.entries.find((entry) => entry.key === agentinxKey)?.detail).toContain("CODEX_HOME/skills/");
    expect(snapshot.warnings).toEqual([]);
  });

  it("keeps ACPX custom skill selection tracked but unsupported", async () => {
    const snapshot = await listAcpxSkills({
      agentId: "agent-3",
      companyId: "company-1",
      adapterType: "acpx_local",
      config: {
        agent: "custom",
        agentinxSkillSync: {
          desiredSkills: [agentinxKey],
        },
      },
    });

    expect(snapshot.supported).toBe(false);
    expect(snapshot.mode).toBe("unsupported");
    expect(snapshot.desiredSkills).toContain(agentinxKey);
    expect(snapshot.entries.find((entry) => entry.key === agentinxKey)?.desired).toBe(true);
    expect(snapshot.entries.find((entry) => entry.key === agentinxKey)?.state).toBe("available");
    expect(snapshot.entries.find((entry) => entry.key === agentinxKey)?.detail).toContain("stored in agentinx only");
    expect(snapshot.warnings).toContain(
      "Custom ACP commands do not expose a agentinx skill integration contract yet; selected skills are tracked only.",
    );
  });
});
