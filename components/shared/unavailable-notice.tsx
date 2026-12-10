import { ApiError } from '@/lib/api/client';

/** True when the API answered that the endpoint is missing or not allowed for this build. */
export function isUnavailableError(error: unknown): boolean {
  return error instanceof ApiError && [403, 404, 405, 501].includes(error.status);
}

export function UnavailableNotice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div role="status" className="rounded-[12px] border border-[#f5c842]/40 bg-[#fffbeb] px-6 py-4">
      <p className="text-[14px] font-semibold text-[#92650a]">{title}</p>
      <p className="mt-1 text-[13px] text-[#92650a]">{children}</p>
    </div>
  );
}
