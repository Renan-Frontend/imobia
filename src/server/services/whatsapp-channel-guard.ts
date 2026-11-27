import "server-only";

/**
 * Impede vincular phone_number_id já pertencente a outra organização.
 */
export function assertWhatsappChannelOwnership(params: {
  requesterOrganizationId: string;
  existingOrganizationId: string | null | undefined;
}): { ok: true } | { ok: false; message: string } {
  if (!params.existingOrganizationId) return { ok: true };
  if (params.existingOrganizationId === params.requesterOrganizationId) {
    return { ok: true };
  }
  return {
    ok: false,
    message: "Este Phone Number ID já está vinculado a outra imobiliária.",
  };
}
