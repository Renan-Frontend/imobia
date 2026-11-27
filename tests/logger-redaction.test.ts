import { describe, expect, it, vi } from "vitest";
import { logStructured } from "@/server/observability/logger";

describe("logStructured redaction", () => {
  it("não imprime secrets em claro", () => {
    const spy = vi.spyOn(console, "info").mockImplementation(() => undefined);
    logStructured("info", "test", {
      access_token: "secret-token",
      OPENAI_API_KEY: "sk-test",
      organizationId: "org-1",
    });
    const line = spy.mock.calls[0]?.[0] as string;
    expect(line).toContain("[redacted]");
    expect(line).not.toContain("secret-token");
    expect(line).not.toContain("sk-test");
    expect(line).toContain("org-1");
    spy.mockRestore();
  });
});
