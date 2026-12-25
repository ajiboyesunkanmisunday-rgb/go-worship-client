import type { Metadata } from 'next';
import { GooglePopupBridge } from '@/components/auth/google-popup-bridge';
import { findChurchByHost } from '@/lib/api/church-sign-in';
import { isSignInState, parseChurchOrigin } from '@/lib/google-central';

export const metadata: Metadata = { title: 'Continue with Google', robots: { index: false } };

type Params = Promise<Record<string, string | string[] | undefined>>;

const single = (value: string | string[] | undefined) => (typeof value === 'string' ? value : undefined);

/**
 * The window a church page opens for Google sign-in. It hands the credential
 * only to the exact address that opened it, and only when that address belongs
 * to a church.
 */
export default async function GooglePopupPage({ searchParams }: { searchParams: Params }) {
  const query = await searchParams;
  const origin = parseChurchOrigin(single(query.origin));
  const state = single(query.state);
  const church =
    origin && isSignInState(state) ? await findChurchByHost(new URL(origin).hostname).catch(() => null) : null;

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[420px] flex-col items-center justify-center gap-5 px-6 py-10 text-center">
      {origin && church && isSignInState(state) ? (
        <GooglePopupBridge origin={origin} host={church.domain} state={state} />
      ) : (
        <>
          <h1 className="text-page-title">Google sign-in could not start</h1>
          <p className="text-[15px] font-light">
            Close this window and choose Continue with Google again on your church&apos;s sign-in page.
          </p>
        </>
      )}
    </main>
  );
}
