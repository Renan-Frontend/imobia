import "server-only";

/**
 * Normaliza destinatário para a Cloud API.
 * No BR, o wa_id inbound às vezes vem sem o 9º dígito; a allow list
 * da Meta costuma ter o número com 9 — aí o envio dá #131030.
 */
export function normalizeWhatsappRecipient(waId: string): string {
  const digits = waId.replace(/\D/g, "");
  // 55 + DDD(2) + 8 dígitos (sem o 9) → insere 9
  const brWithoutNine = /^55(\d{2})(\d{8})$/.exec(digits);
  if (brWithoutNine) {
    return `55${brWithoutNine[1]}9${brWithoutNine[2]}`;
  }
  return digits;
}
