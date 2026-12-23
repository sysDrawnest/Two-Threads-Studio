/**
 * Central WhatsApp helper for TwoThreads Studio custom orders & inquiries.
 * Set VITE_WHATSAPP_NUMBER in your environment (digits only with country code,
 * e.g. "919876543210") or replace the fallback below.
 */
export const WHATSAPP_NUMBER =
  (import.meta.env.VITE_WHATSAPP_NUMBER as string | undefined)?.replace(/\D/g, '') ||
  '910000000000';

export function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}
