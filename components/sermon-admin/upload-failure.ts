export type UploadFailure = { label: string; reason: string };

// The API's file storage turns away every audio and video type, so retrying cannot work.
const REFUSED_RECORDING = /^Unsupported contentType: (audio|video)\//;

/** What to show when a sermon was saved but some of its files were not. */
export function uploadFailureMessage(failures: UploadFailure[]): string {
  const retryable = failures.filter((f) => !REFUSED_RECORDING.test(f.reason));
  const recording =
    retryable.length < failures.length ? ' Audio and video recordings cannot be uploaded at the moment.' : '';
  if (retryable.length === 0) return `The sermon details are saved.${recording}`;
  const reasons = retryable.map((f) => `${f.label}: ${f.reason}`).join(' ');
  return `The sermon details are saved, but not every file uploaded. ${reasons} Save again to retry.${recording}`;
}
