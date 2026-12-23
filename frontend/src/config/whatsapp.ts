/**
 * Central WhatsApp helper for TwoThreads Studio custom orders & inquiries.
 * Set VITE_WHATSAPP_NUMBER in your environment (digits only with country code,
 * e.g. "919876543210") or replace the fallback below.
 */
export const WHATSAPP_NUMBER =
  (import.meta.env.VITE_WHATSAPP_NUMBER as string | undefined)?.replace(/\D/g, '') ||
  '910000000000';

export function buildWhatsAppUrl(message: string, phoneOverride?: string | null): string {
  const digits = phoneOverride ? phoneOverride.replace(/\D/g, '') : '';
  const target = digits.length >= 7 ? digits : WHATSAPP_NUMBER;
  return `https://wa.me/${target}?text=${encodeURIComponent(message)}`;
}
