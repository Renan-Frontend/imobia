import { describe, expect, it } from "vitest";
import { assertWhatsappChannelOwnership } from "@/server/services/whatsapp-channel-guard";

describe("assertWhatsappChannelOwnership", () => {
  const orgA = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1";
  const orgB = "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2";

  it("permite canal novo ou do mesmo tenant", () => {
    expect(
      assertWhatsappChannelOwnership({
        requesterOrganizationId: orgA,
        existingOrganizationId: null,
      }).ok,
    ).toBe(true);
    expect(
      assertWhatsappChannelOwnership({
        requesterOrganizationId: orgA,
        existingOrganizationId: orgA,
      }).ok,
    ).toBe(true);
  });

  it("bloqueia phone_number_id de outro tenant", () => {
    const result = assertWhatsappChannelOwnership({
      requesterOrganizationId: orgA,
      existingOrganizationId: orgB,
    });
    expect(result.ok).toBe(false);
  });
});
