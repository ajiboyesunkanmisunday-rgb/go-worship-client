import { UnavailableNotice } from '@/components/shared/unavailable-notice';

export default function MinistryUploadedMediaPage() {
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-[26px] font-bold lg:text-[32px]">Uploaded Media</h1>
      <UnavailableNotice title="The list of uploaded files is not available yet">
        Audio, video and notes are attached when you add or edit a sermon.
      </UnavailableNotice>
    </div>
  );
}
