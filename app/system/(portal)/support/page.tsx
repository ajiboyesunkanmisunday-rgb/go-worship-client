import { UnavailableNotice } from '@/components/shared/unavailable-notice';

/** System → Support Management (778:38441). The API has no support ticket endpoints. */
export default function SystemSupportPage() {
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-[26px] font-bold lg:text-[32px]">Support Management</h1>
      <UnavailableNotice title="Support tickets are not available">
        The platform does not store support tickets yet, so there is nothing to read or reply to here.
      </UnavailableNotice>
    </div>
  );
}
