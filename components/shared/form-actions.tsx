import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';

/** The foot of a form: Cancel and the submit button, sized to their labels and aligned to the right. */
export function FormActions({
  label,
  disabled,
  onCancel,
}: {
  label: ReactNode;
  disabled?: boolean;
  onCancel?: () => void;
}) {
  return (
    <div className="sticky bottom-0 mt-1 flex flex-wrap items-center justify-end gap-3 border-t border-[#f2f2f2] bg-white/95 py-3 backdrop-blur">
      {onCancel && (
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
      )}
      <Button type="submit" disabled={disabled} className="min-w-[120px]">
        {label}
      </Button>
    </div>
  );
}
