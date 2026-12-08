'use client';

import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';

export default function MinistryPasswordPolicyPage() {
  const [form, setForm] = useState({
    minLength: '8',
    requireUppercase: true,
    requireLowercase: true,
    requireNumbers: true,
    requireSymbols: false,
    maxAge: '90',
    preventReuse: '5',
    lockoutAttempts: '5',
  });
  const [saved, setSaved] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-gray-500 mb-1">
          ACCESS ADMINISTRATION
        </p>
        <h1 className="text-[26px] font-bold lg:text-[32px]">Password policy</h1>
        <p className="mt-1 text-[14px] text-brand-gray-500">
          Configure the password requirements that apply to all tenant users.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5 max-w-[600px]">
        <div className="rounded-[14px] bg-white p-6 flex flex-col gap-5">
          <div className="flex items-center gap-2 mb-1">
            <ShieldCheck className="size-4 text-brand-blue" />
            <p className="text-[15px] font-semibold">Complexity requirements</p>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[13px] font-medium">Minimum password length</label>
            <input
              type="number"
              min={6}
              max={128}
              value={form.minLength}
              onChange={(e) => setForm((p) => ({ ...p, minLength: e.target.value }))}
              className="h-[42px] w-[120px] rounded-[8px] border border-[#ddd] px-3 text-[13px] outline-none focus:border-brand-blue"
            />
          </div>

          {(['requireUppercase', 'requireLowercase', 'requireNumbers', 'requireSymbols'] as const).map((key) => {
            const labels: Record<string, string> = {
              requireUppercase: 'Require uppercase letters',
              requireLowercase: 'Require lowercase letters',
              requireNumbers: 'Require numbers',
              requireSymbols: 'Require special characters',
            };
            return (
              <label key={key} className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form[key]}
                  onChange={(e) => setForm((p) => ({ ...p, [key]: e.target.checked }))}
                  className="size-4 accent-brand-blue"
                />
                <span className="text-[13px]">{labels[key]}</span>
              </label>
            );
          })}
        </div>

        <div className="rounded-[14px] bg-white p-6 flex flex-col gap-5">
          <p className="text-[15px] font-semibold">Rotation &amp; lockout</p>

          <div className="flex flex-col gap-1.5">
            <label className="text-[13px] font-medium">Password expiry (days)</label>
            <p className="text-[12px] text-brand-gray-500">Set to 0 to disable expiry.</p>
            <input
              type="number"
              min={0}
              value={form.maxAge}
              onChange={(e) => setForm((p) => ({ ...p, maxAge: e.target.value }))}
              className="h-[42px] w-[120px] rounded-[8px] border border-[#ddd] px-3 text-[13px] outline-none focus:border-brand-blue"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[13px] font-medium">Prevent reuse of last N passwords</label>
            <input
              type="number"
              min={0}
              max={24}
              value={form.preventReuse}
              onChange={(e) => setForm((p) => ({ ...p, preventReuse: e.target.value }))}
              className="h-[42px] w-[120px] rounded-[8px] border border-[#ddd] px-3 text-[13px] outline-none focus:border-brand-blue"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[13px] font-medium">Account lockout after N failed attempts</label>
            <input
              type="number"
              min={1}
              max={20}
              value={form.lockoutAttempts}
              onChange={(e) => setForm((p) => ({ ...p, lockoutAttempts: e.target.value }))}
              className="h-[42px] w-[120px] rounded-[8px] border border-[#ddd] px-3 text-[13px] outline-none focus:border-brand-blue"
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            className="flex h-[42px] items-center gap-2 rounded-[8px] bg-brand-blue px-6 text-[13px] font-medium text-white hover:opacity-90"
          >
            {saved ? 'Saved' : 'Save policy'}
          </button>
        </div>
      </form>
    </div>
  );
}
