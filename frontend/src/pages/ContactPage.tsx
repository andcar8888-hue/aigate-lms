import { buildWhatsAppContactUrl } from '../lib/whatsapp';

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
      <h1 className="text-3xl font-bold text-slate-900">Get in touch</h1>
      <p className="mt-3 text-slate-600">
        Have a question about a course, pricing, or anything else? Message us on WhatsApp and we'll
        get back to you as soon as we can.
      </p>

      <a
        href={buildWhatsAppContactUrl()}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-8 inline-flex items-center gap-2 rounded-md bg-brand-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
      >
        Chat with us on WhatsApp
      </a>
    </div>
  );
}
