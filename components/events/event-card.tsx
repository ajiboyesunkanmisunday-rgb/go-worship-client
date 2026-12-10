import { MapPinIcon } from '@/icons/location';
import { NotepadIcon } from '@/icons/notes';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { Button } from '../ui/button';
import { formatEventTime, type MemberEvent } from './use-member-events';

type Props = {
  event: MemberEvent;
  isPast?: boolean;
};

export function EventCard({ event, isPast }: Props) {
  const when = formatEventTime(event.startAt);

  return (
    <article
      className={cn(
        'w-full p-4 border border-[#E0E0E0] rounded-[16px]',
        'flex flex-col justify-start items-start gap-3'
      )}
    >
      <p className="text-[#212121] md:text-[18px] leading-[96%] -tracking-[1%]">
        {event.title}
      </p>

      {event.description && (
        <p className="font-light text-[14px] md:text-[16px] leading-[137%] -tracking-[1%] line-clamp-2">
          {event.description}
        </p>
      )}

      <div className="w-full flex flex-wrap justify-start items-center gap-4">
        {when && (
          <span className="flex justify-start items-center gap-2">
            <NotepadIcon />
            <span className="text-[14px]">{when}</span>
          </span>
        )}

        {event.location && (
          <span className="flex justify-start items-center gap-2">
            <MapPinIcon />
            <span className="text-[14px]">{event.location}</span>
          </span>
        )}
      </div>

      {!isPast && event.registered && (
        <div
          className={cn(
            'h-[40px] px-6 py-2 bg-[#34A853] w-fit',
            'flex justify-center items-center text-white rounded-[8px]'
          )}
        >
          I&apos;m attending
        </div>
      )}
      {!isPast && !event.registered && (
        <div className="flex items-center gap-3">
          <Button variant="outline" asChild className="h-[40px] w-fit! px-6">
            <Link href={`/dashboard/events/${event.id}`} className="no-underline">
              View
            </Link>
          </Button>
          {event.registrationRequired && (
            <Button asChild className="h-[40px] w-fit! px-6">
              <Link href={`/dashboard/events/${event.id}/register`} className="no-underline">
                Register
              </Link>
            </Button>
          )}
        </div>
      )}
    </article>
  );
}
