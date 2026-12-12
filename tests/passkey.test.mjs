import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPasskey, getPasskey, passkeyError, passkeyOptions } from '../lib/passkey.ts';

const buffer = (text) => new TextEncoder().encode(text).buffer;
const base64url = (text) => Buffer.from(text).toString('base64url');
const read = (value) => new TextDecoder().decode(value);

test('asks for a passkey with decoded options and returns an encoded answer', async () => {
  let asked;
  const credentials = {
    get: async (request) => {
      asked = request.publicKey;
      return {
        id: 'key-1',
        rawId: buffer('raw'),
        type: 'public-key',
        response: { clientDataJSON: buffer('client'), authenticatorData: buffer('auth'), signature: buffer('sig') },
      };
    },
  };
  const options = { publicKey: { challenge: base64url('ask?>'), allowCredentials: [{ type: 'public-key', id: base64url('one') }] } };
  const answer = JSON.parse(await getPasskey(JSON.stringify(options), credentials));
  assert.equal(read(asked.challenge), 'ask?>');
  assert.equal(read(asked.allowCredentials[0].id), 'one');
  assert.equal(answer.rawId, base64url('raw'));
  assert.equal(answer.response.signature, base64url('sig'));
  assert.equal(answer.response.userHandle, null);
});

test('creates a passkey for the user named in the options', async () => {
  let asked;
  const credentials = {
    create: async (request) => {
      asked = request.publicKey;
      return {
        id: 'key-2',
        rawId: buffer('raw'),
        type: 'public-key',
        response: { clientDataJSON: buffer('client'), attestationObject: buffer('proof'), getTransports: () => ['internal'] },
      };
    },
  };
  const options = { challenge: base64url('new'), user: { id: base64url('u1'), name: 'admin@church.test' } };
  const answer = JSON.parse(await createPasskey(JSON.stringify(options), credentials));
  assert.equal(read(asked.user.id), 'u1');
  assert.equal(asked.user.name, 'admin@church.test');
  assert.deepEqual(answer.response.transports, ['internal']);
  assert.equal(answer.response.attestationObject, base64url('proof'));
});

test('says why a passkey step stopped', () => {
  assert.match(passkeyError(Object.assign(new Error('x'), { name: 'NotAllowedError' })), /cancelled or timed out/);
  assert.match(passkeyError(Object.assign(new Error('x'), { name: 'SecurityError' })), /web address/);
  assert.throws(() => passkeyOptions({}), /did not send/);
});
