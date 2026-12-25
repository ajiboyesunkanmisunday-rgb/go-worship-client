/**
 * Google Identity Services (GIS) helper.
 *
 * Renders Google's sign-in button, which hands back an ID token. The BFF route
 * at /bff/auth/google forwards it to POST /auth/google, which accepts church
 * members only.
 */

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize(config: GoogleIdConfig): void;
          renderButton(element: HTMLElement, options: Record<string, unknown>): void;
        };
      };
    };
  }
}

type GoogleIdConfig = {
  client_id: string;
  callback: (response: { credential: string }) => void;
  ux_mode?: 'popup' | 'redirect';
  nonce?: string;
};

export const GOOGLE_CLIENT_ID =
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? '';

let scriptPromise: Promise<void> | null = null;

function loadGisScript(): Promise<void> {
  if (typeof window === 'undefined') return Promise.reject(new Error('Server-side'));
  if (window.google?.accounts?.id) return Promise.resolve();
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.getElementById('gis-script');
    if (existing) {
      existing.addEventListener('load', () => resolve());
      return;
    }
    const script = document.createElement('script');
    script.id = 'gis-script';
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () =>
      reject(new Error('Failed to load Google Identity Services'));
    document.head.appendChild(script);
  });
  return scriptPromise;
}

/** Draws Google's button inside `element`. Rejects if Google's script cannot load. */
export function renderGoogleButton(
  element: HTMLElement,
  onCredential: (idToken: string) => void,
  nonce?: string
): Promise<void> {
  return loadGisScript().then(() => {
    const identity = window.google!.accounts.id;
    identity.initialize({
      client_id: GOOGLE_CLIENT_ID,
      callback: ({ credential }) => onCredential(credential),
      ux_mode: 'popup',
      nonce,
    });
    identity.renderButton(element, {
      theme: 'outline',
      size: 'large',
      text: 'continue_with',
      // Google draws the button no wider than 400 pixels.
      width: Math.min(400, element.clientWidth),
    });
  });
}
