import { ChangePasswordCard } from '@/components/shared/change-password-card';
import { UnavailableNotice } from '@/components/shared/unavailable-notice';

export default function MinistryPasswordPolicyPage() {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-gray-500 mb-1">
          ACCESS ADMINISTRATION
        </p>
        <h1 className="text-[26px] font-bold lg:text-[32px]">Password policy</h1>
        <p className="mt-1 text-[14px] text-brand-gray-500">
          Password requirements that apply to your church&apos;s users.
        </p>
      </div>

      <div className="max-w-[600px]">
        <UnavailableNotice title="Password policy cannot be changed here">
          Password length, complexity and expiry are set for the whole platform and cannot yet be
          changed by a church.
        </UnavailableNotice>
      </div>

      <ChangePasswordCard />
    </div>
  );
}
