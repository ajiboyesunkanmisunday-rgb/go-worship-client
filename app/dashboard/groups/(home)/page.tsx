import { GroupsNotice } from '@/components/groups/groups-unavailable';

export default function GroupsHomePage() {
  return (
    <div className="w-full flex flex-col justify-start items-start gap-10">
      <div className="flex flex-col justify-start items-start gap-4">
        <h1 className="text-[20px] md:text-[32px] leading-[100%] tracking-[0%] font-bold">
          My Group
        </h1>
        <p className="w-full md:max-w-[400px] lg:max-w-[580px] font-light leading-[150%] tracking-[0%] text-[16px]">
          Connect with smaller communities and grow spiritually through
          fellowship.
        </p>
      </div>
      <div className="w-full">
        <GroupsNotice />
      </div>
    </div>
  );
}
