import { Globe } from 'lucide-react';
import { CustomDomainPanel } from '@/components/ministry/custom-domain-panel';

export default function CustomDomainPage() {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start gap-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-brand-blue/10">
          <Globe className="size-5 text-brand-blue" />
        </span>
        <div>
          <h1 className="text-page-title">Custom domain</h1>
          <p className="mt-1 text-page-subtitle">
            Connect your own domain to your church&apos;s public website.
          </p>
        </div>
      </div>
      <CustomDomainPanel />
    </div>
  );
}
