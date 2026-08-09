const WHATSAPP_NUMBER = import.meta.env.VITE_WHATSAPP_NUMBER;

export function buildWhatsAppEnrollUrl(courseName: string): string {
  const message = `Hi! I'd like to enroll in "${courseName}" at AiGate Academy.`;
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export function buildWhatsAppContactUrl(): string {
  return `https://wa.me/${WHATSAPP_NUMBER}`;
}

export function buildWhatsAppCertificateRequestUrl(courseName: string): string {
  const message = `Certificate request: I've completed "${courseName}" at AiGate Academy and would like to request my certificate.`;
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}
