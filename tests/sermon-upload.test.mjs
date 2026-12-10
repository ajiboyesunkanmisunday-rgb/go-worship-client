import assert from 'node:assert/strict';
import { test } from 'node:test';
import { uploadFailureMessage } from '../components/sermon-admin/upload-failure.ts';

const refused = { label: 'Audio recording', reason: 'Unsupported contentType: audio/mpeg' };
const interrupted = { label: 'Cover image', reason: 'Upload failed (502)' };

test('a refused recording is explained without asking for a retry', () => {
  assert.equal(
    uploadFailureMessage([refused]),
    'The sermon details are saved. Audio and video recordings cannot be uploaded at the moment.'
  );
});

test('another failed file keeps its reason and can be retried', () => {
  assert.equal(
    uploadFailureMessage([interrupted]),
    'The sermon details are saved, but not every file uploaded. Cover image: Upload failed (502) Save again to retry.'
  );
});

test('both kinds of failure are reported together', () => {
  const message = uploadFailureMessage([{ ...refused, reason: 'Unsupported contentType: video/mp4' }, interrupted]);
  assert.match(message, /Cover image: Upload failed \(502\) Save again to retry\./);
  assert.match(message, /Audio and video recordings cannot be uploaded at the moment\.$/);
  assert.doesNotMatch(message, /contentType/);
});
