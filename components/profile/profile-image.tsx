'use client';

import { cn } from '@/lib/utils';
import { Button } from '../ui/button';
import { CameraIcon } from '@/icons/media';
import { useRef, useState } from 'react';
import Image from 'next/image';
import { UserProfile } from '@/types/user';
import { uploadSelfAvatar } from '@/lib/api/auth';
import { toast } from 'sonner';

type Props = {
  user: UserProfile;
};

export function ProfileImageSection({ user }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);

  const [selected, setSelected] = useState<{ file: File; url: string } | null>(null);
  const [uploadedUrl, setUploadedUrl] = useState<string>();
  const [brokenUrl, setBrokenUrl] = useState<string>();
  const [uploading, setUploading] = useState(false);

  const handleUpload = async () => {
    if (!selected) return;
    setUploading(true);
    try {
      const saved = await uploadSelfAvatar(selected.file);
      setUploadedUrl(saved.avatarUrl ?? selected.url);
      setSelected(null);
      toast.success('Profile photo updated.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not upload photo.');
    } finally {
      setUploading(false);
    }
  };

  const storedUrl = uploadedUrl ?? user.profileImage;
  const photo = selected?.url ?? (storedUrl !== brokenUrl ? storedUrl : undefined);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelected({ file, url: URL.createObjectURL(file) });
    }
  };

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
          onChange={handleFileChange}
        />

        <Image
          src={photo ?? '/User.svg'}
          alt="User Image"
          width={photo ? 115 : 77}
          height={photo ? 115 : 77}
          unoptimized={Boolean(photo)}
          onError={() => setBrokenUrl(photo)}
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
            onClick={() => void handleUpload()}
            className="mt-1 h-[34px] px-4 text-[13px]"
          >
            {uploading ? 'Saving…' : 'Save photo'}
          </Button>
        )}
      </div>
    </div>
  );
}
