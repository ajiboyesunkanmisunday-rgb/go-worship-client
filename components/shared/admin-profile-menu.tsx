'use client';

import { cn } from '@/lib/utils';
import { LogOut, Settings, UserRound } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { getProfile, getSessionRoles } from '@/lib/api/auth';
import { AccountAvatar } from '@/components/profile/account-avatar';
import { initialsOf, onProfilePhoto } from '@/lib/profile-photo';
import { useSignOut } from '@/components/shared/use-sign-out';

function roleLabel(roles: string[]): string {
  if (!roles.length) return '';
  const r = roles[0].replace(/^ROLE_/, '');
  return r
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function AdminProfileMenu({
  profileHref,
  settingsHref,
  tone = 'light',
}: {
  profileHref: string;
  /** Omit when the portal has no settings page apart from the profile. */
  settingsHref?: string;
  tone?: 'light' | 'dark';
}) {
  const signOut = useSignOut();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const [displayName, setDisplayName] = useState('');
  const [displayRole, setDisplayRole] = useState('');
  const [photoUrl, setPhotoUrl] = useState<string>();

  useEffect(() => onProfilePhoto(setPhotoUrl), []);

  useEffect(() => {
    getProfile()
      .then((p) => {
        if (p.displayName) setDisplayName(p.displayName);
        if (p.avatarUrl) setPhotoUrl(p.avatarUrl);
      })
      .catch(() => {});
    getSessionRoles()
      .then((roles) => setDisplayRole(roleLabel(roles)))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const handleLogout = () => {
    setOpen(false);
    void signOut();
  };

  const initials = initialsOf(displayName);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        aria-label="Account menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'flex items-center gap-2 rounded-full py-1 pl-1 pr-2 transition-colors',
          tone === 'dark'
            ? 'hover:bg-white/10'
            : 'hover:bg-[#f4f4f4]'
        )}
      >
        <AccountAvatar
          url={photoUrl}
          initials={initials}
          className={cn(
            'size-8 text-[12px] font-bold',
            tone === 'dark'
              ? 'bg-white/20 text-white'
              : 'bg-brand-blue/15 text-brand-blue'
          )}
        />
        <span className="hidden flex-col items-start md:flex">
          <span
            className={cn(
              'text-[13px] font-medium leading-tight',
              tone === 'dark' ? 'text-white' : 'text-[#1a1a1a]'
            )}
          >
            {displayName}
          </span>
          {displayRole && (
            <span
              className={cn(
                'text-[11px] leading-tight',
                tone === 'dark' ? 'text-white/60' : 'text-brand-gray-400'
              )}
            >
              {displayRole}
            </span>
          )}
        </span>
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-[calc(100%+10px)] z-50 w-[260px] overflow-hidden rounded-[14px] border border-[#e8e8e8] bg-white shadow-[0_16px_48px_rgba(0,0,0,0.16)]"
        >
          {/* Leadremit branded header */}
          <div className="flex items-center gap-2 bg-brand-navy px-4 py-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/leadremit-logo-white.svg"
              alt="Leadremit"
              className="h-[20px] w-auto"
            />
            <span className="text-[12px] font-semibold text-white/80">Account</span>
          </div>

          {/* User identity */}
          <div className="flex items-center gap-3 border-b border-[#f0f0f0] px-4 py-3">
            <AccountAvatar
              url={photoUrl}
              initials={initials}
              className="size-9 bg-brand-blue/15 text-[12px] font-bold text-brand-blue"
            />
            <span className="min-w-0">
              <span className="block truncate text-[13px] font-semibold text-[#1a1a1a]">
                {displayName}
              </span>
              <span className="block truncate text-[11px] text-brand-gray-500">
                {displayRole}
              </span>
            </span>
          </div>

          {/* Menu items */}
          <div className="p-1.5">
            <Link
              href={profileHref}
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-[8px] px-3 py-2.5 text-[13px] text-[#343434] no-underline transition-colors hover:bg-[#f4f7ff]"
            >
              <UserRound className="size-4" />
              Profile
            </Link>

            {settingsHref && (
              <Link
                href={settingsHref}
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 rounded-[8px] px-3 py-2.5 text-[13px] text-[#343434] no-underline transition-colors hover:bg-[#f4f7ff]"
              >
                <Settings className="size-4" />
                Settings
              </Link>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-2.5 rounded-[8px] px-3 py-2.5 text-left text-[13px] text-[#eb0000] transition-colors hover:bg-[#fde8e8]"
            >
              <LogOut className="size-4" />
              Log out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
