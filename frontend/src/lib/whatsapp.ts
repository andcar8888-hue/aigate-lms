const WHATSAPP_NUMBER = import.meta.env.VITE_WHATSAPP_NUMBER;

export function buildWhatsAppEnrollUrl(courseName: string): string {
  const message = `Hi! I'd like to enroll in "${courseName}" at AiGate Academy.`;
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export function buildWhatsAppContactUrl(): string {
  return `https://wa.me/${WHATSAPP_NUMBER}`;
}
