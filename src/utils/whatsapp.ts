/**
 * Builds a wa.me deep link using NEXT_PUBLIC_WHATSAPP_NUMBER.
 * Falls back cleanly if the env var has formatting characters (+, spaces, dashes).
 */
export function getWhatsAppLink(prefillMessage?: string): string {
    const raw = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '2348000000000';
    const digitsOnly = raw.replace(/[^0-9]/g, '') || '2348000000000';
    if (prefillMessage) {
        return `https://wa.me/${digitsOnly}?text=${encodeURIComponent(prefillMessage)}`;
    }
    return `https://wa.me/${digitsOnly}`;
}
