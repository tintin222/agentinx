import { describe, expect, it } from "vitest";
import { agentinxConfigSchema } from "./config-schema.js";

describe("agentinx config schema", () => {
  it("defaults omitted runtime paths to legacy instance-root locations", () => {
    const parsed = agentinxConfigSchema.parse({
      $meta: {
        version: 1,
        updatedAt: "2026-05-10T00:00:00.000Z",
        source: "configure",
      },
      database: {
        mode: "embedded-postgres",
      },
      logging: {
        mode: "file",
      },
      server: {},
    });

    expect(parsed.database.embeddedPostgresDataDir).toBe("~/.agentinx/instances/default/db");
    expect(parsed.database.backup.dir).toBe("~/.agentinx/instances/default/data/backups");
    expect(parsed.logging.logDir).toBe("~/.agentinx/instances/default/logs");
    expect(parsed.storage.localDisk.baseDir).toBe("~/.agentinx/instances/default/data/storage");
    expect(parsed.secrets.localEncrypted.keyFilePath).toBe("~/.agentinx/instances/default/secrets/master.key");
  });
});
