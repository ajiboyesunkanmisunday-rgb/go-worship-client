'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { uploadSelfAvatar } from '@/lib/api/auth';
import { announceProfilePhoto, photoProblem } from '@/lib/profile-photo';
import { photoPreviewDataUrl, rememberPhoto } from '@/lib/profile-photo-cache';

/** Choosing, previewing and saving the signed-in user's profile photo. */
export function useProfilePhoto(storedUrl?: string) {
  const [selected, setSelected] = useState<{ file: File; url: string } | null>(null);
  const [savedUrl, setSavedUrl] = useState<string>();
  const [brokenUrl, setBrokenUrl] = useState<string>();
  const [uploading, setUploading] = useState(false);

  const current = savedUrl ?? storedUrl;
  const photo = selected?.url ?? (current !== brokenUrl ? current : undefined);

  const choose = (file: File | undefined) => {
    if (!file) return;
    const problem = photoProblem(file);
    if (problem) {
      toast.error(problem);
      return;
    }
    if (selected) URL.revokeObjectURL(selected.url);
    setSelected({ file, url: URL.createObjectURL(file) });
  };

  const cancel = () => {
    if (selected) URL.revokeObjectURL(selected.url);
    setSelected(null);
  };

  const save = async () => {
    if (!selected) return;
    setUploading(true);
    try {
      const saved = await uploadSelfAvatar(selected.file);
      const copy = await photoPreviewDataUrl(selected.file).catch(() => undefined);
      if (copy && saved.id && saved.avatarPath) rememberPhoto(saved.id, saved.avatarPath, copy);
      const url = saved.avatarUrl ?? copy ?? selected.url;
      setSavedUrl(url);
      setSelected(null);
      announceProfilePhoto(url);
      toast.success('Profile photo updated.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not upload photo.');
    } finally {
      setUploading(false);
    }
  };

  return { photo, selected, uploading, choose, cancel, save, markBroken: () => setBrokenUrl(photo) };
}
