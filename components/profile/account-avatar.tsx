'use client';

import Image from 'next/image';
import { UserRound } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';

/** A round profile photo, or the person's initials when there is none or it cannot load. */
export function AccountAvatar({
  url,
  initials,
  name = '',
  className,
}: {
  url?: string;
  initials: string;
  name?: string;
  className?: string;
}) {
  const [broken, setBroken] = useState<string>();
  const showPhoto = Boolean(url) && url !== broken;

  return (
    <span className={cn('relative flex shrink-0 items-center justify-center overflow-hidden rounded-full', className)}>
      {showPhoto ? (
        <Image
          src={url!}
          alt={name}
          fill
          sizes="160px"
          unoptimized
          onError={() => setBroken(url)}
          className="object-cover"
        />
      ) : (
        initials || <UserRound className="size-1/2" aria-hidden="true" />
      )}
    </span>
  );
}
