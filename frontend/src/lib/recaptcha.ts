const SITE_KEY = import.meta.env.VITE_RECAPTCHA_SITE_KEY;

declare global {
  interface Window {
    grecaptcha?: {
      ready: (cb: () => void) => void;
      execute: (siteKey: string, options: { action: string }) => Promise<string>;
    };
  }
}

let scriptLoadPromise: Promise<void> | null = null;

function loadScript(): Promise<void> {
  if (scriptLoadPromise) return scriptLoadPromise;
  scriptLoadPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `https://www.google.com/recaptcha/api.js?render=${SITE_KEY}`;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load reCAPTCHA script'));
    document.head.appendChild(script);
  });
  return scriptLoadPromise;
}

// Mirrors the backend's dev bypass (RECAPTCHA_SECRET_KEY unset -> skip verification):
// without a site key configured, resolve a placeholder token instead of blocking login.
export async function getRecaptchaToken(action: string): Promise<string> {
  if (!SITE_KEY) {
    console.warn('[recaptcha] VITE_RECAPTCHA_SITE_KEY not set — using a dev placeholder token');
    return 'dev-bypass';
  }

  await loadScript();
  return new Promise((resolve, reject) => {
    window.grecaptcha!.ready(() => {
      window.grecaptcha!.execute(SITE_KEY, { action }).then(resolve).catch(reject);
    });
  });
}
