/**
 * Passkeys (WebAuthn). The server sends the browser's options as JSON with
 * binary values in base64url, and expects the answer back the same way.
 */

type Json = Record<string, unknown>;

export const passkeysSupported = () =>
  typeof window !== 'undefined' && typeof window.PublicKeyCredential === 'function';

function bytes(value: unknown): ArrayBuffer {
  const base64 = String(value).replaceAll('-', '+').replaceAll('_', '/');
  const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0)).buffer;
}

const encoded = (value: ArrayBuffer) =>
  btoa(String.fromCharCode(...new Uint8Array(value)))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '');

const withIds = (list: unknown) =>
  (list as Json[] | undefined)?.map((item) => ({ ...item, id: bytes(item.id) }));

/** The options inside the reply that starts a passkey step, as JSON text. */
export function passkeyOptions(reply: { optionsJson?: unknown; payloadJson?: unknown } | null | undefined): string {
  const options = reply?.optionsJson ?? reply?.payloadJson;
  if (typeof options !== 'string' || !options) throw new Error('The server did not send the passkey details.');
  return options;
}

function parsed(optionsJson: string): Json {
  const options = JSON.parse(optionsJson) as Json;
  return (options.publicKey ?? options) as Json;
}

/** Creates a passkey on this device and returns what the server needs to save it. */
export async function createPasskey(optionsJson: string, credentials = globalThis.navigator?.credentials) {
  if (!credentials) throw new Error('This browser does not support passkeys.');
  const options = parsed(optionsJson);
  const user = options.user as Json;
  const credential = (await credentials.create({
    publicKey: {
      ...options,
      challenge: bytes(options.challenge),
      user: { ...user, id: bytes(user.id) },
      excludeCredentials: withIds(options.excludeCredentials),
    } as unknown as PublicKeyCredentialCreationOptions,
  })) as PublicKeyCredential | null;
  if (!credential) throw new Error('No passkey was created.');
  const response = credential.response as AuthenticatorAttestationResponse;
  return JSON.stringify({
    id: credential.id,
    rawId: encoded(credential.rawId),
    type: credential.type,
    response: {
      clientDataJSON: encoded(response.clientDataJSON),
      attestationObject: encoded(response.attestationObject),
      transports: response.getTransports?.() ?? [],
    },
  });
}

/** Asks for one of the account's passkeys and returns its signed answer. */
export async function getPasskey(optionsJson: string, credentials = globalThis.navigator?.credentials) {
  if (!credentials) throw new Error('This browser does not support passkeys.');
  const options = parsed(optionsJson);
  const credential = (await credentials.get({
    publicKey: {
      ...options,
      challenge: bytes(options.challenge),
      allowCredentials: withIds(options.allowCredentials),
    } as unknown as PublicKeyCredentialRequestOptions,
  })) as PublicKeyCredential | null;
  if (!credential) throw new Error('No passkey was chosen.');
  const response = credential.response as AuthenticatorAssertionResponse;
  return JSON.stringify({
    id: credential.id,
    rawId: encoded(credential.rawId),
    type: credential.type,
    response: {
      clientDataJSON: encoded(response.clientDataJSON),
      authenticatorData: encoded(response.authenticatorData),
      signature: encoded(response.signature),
      userHandle: response.userHandle ? encoded(response.userHandle) : null,
    },
  });
}

/** What to tell someone when the device or browser stops a passkey step. */
export function passkeyError(error: unknown): string {
  const name = error instanceof Error ? error.name : '';
  if (name === 'NotAllowedError') return 'The passkey request was cancelled or timed out. Try again.';
  if (name === 'SecurityError') return 'Passkeys cannot be used on this web address.';
  if (name === 'InvalidStateError') return 'This device already has a passkey for your account.';
  return error instanceof Error ? error.message : 'The passkey could not be used.';
}
