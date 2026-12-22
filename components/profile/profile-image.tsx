'use client';

import { cn } from '@/lib/utils';
import { Button } from '../ui/button';
import { CameraIcon } from '@/icons/media';
import { useRef } from 'react';
import Image from 'next/image';
import { UserProfile } from '@/types/user';
import { useProfilePhoto } from './use-profile-photo';

type Props = {
  user: UserProfile;
};

export function ProfileImageSection({ user }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { photo, selected, uploading, choose, save, markBroken } = useProfilePhoto(user.profileImage);

  return (
    <div
      className={cn(
        'w-full p-6 md:p-10 rounded-[12.68px] bg-[#FBFBFB]',
        'lg:px-[55px] lg:py-[32px] flex flex-col md:flex-row justify-start md:items-center gap-8'
      )}
    >
      <div
        className={cn(
          'relative rounded-full size-[115px] shrink-0 flex justify-center items-center',
          'border-6 border-t-[#EB0000] border-r-brand-blue border-b-[#34A853] border-l-[#FF8D28]'
        )}
      >
        <input
          type="file"
          className="hidden"
          ref={inputRef}
          accept="image/*"
          onChange={(e) => choose(e.target.files?.[0])}
        />

        <Image
          src={photo ?? '/User.svg'}
          alt="User Image"
          width={photo ? 115 : 77}
          height={photo ? 115 : 77}
          unoptimized={Boolean(photo)}
          onError={markBroken}
          className={cn('object-cover shrink-0', photo ? 'w-full h-full rounded-full' : 'w-[77px] h-[77px]')}
        />

        <Button
          size="icon-lg"
          className={cn(
            'absolute rounded-full shrink-0 -bottom-2 -right-2',
            'bg-white hover:bg-brand-gray-700'
          )}
          onClick={() => inputRef.current?.click()}
        >
          <CameraIcon color="black" className="size-[22px]" />
          <span className="sr-only">Change Profile Image</span>
        </Button>
      </div>

      <div className="flex flex-col justify-start items-start gap-3">
        <p className="font-semibold text-brand-blue text-[18px] leading-[100%] tracking-[0%]">
          {user.firstName} {user.lastName}
        </p>
        <p className="text-[#333333] text-[14px] leading-[100%] tracking-[0%]">
          {user.role}
        </p>
        {selected && (
          <Button
            size="sm"
            disabled={uploading}
            onClick={() => void save()}
            className="mt-1 h-[34px] px-4 text-[13px]"
          >
            {uploading ? 'Saving…' : 'Save photo'}
          </Button>
        )}
      </div>
    </div>
  );
}
