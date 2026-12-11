'use client';
import { cn } from '@/lib/utils';
import { Button } from '../ui/button';
import { PencilIcon } from '@/icons/notes';

type Props = {
  mode: 'view' | 'edit';
  className?: string;
} & React.ComponentProps<'button'>;

export function ActionButton({ mode, className, ...props }: Props) {
  return (
    <Button
      variant={mode === 'view' ? 'default' : 'secondary'}
      className={cn(
        'gap-1 text-[16px] font-semibold leading-[150%] tracking-[0%]',
        {
          'border border-brand-blue/40 bg-white text-brand-blue hover:bg-brand-blue/5 rounded-[8px]':
            mode === 'view',
          'bg-brand-orange hover:bg-brand-orange/90 text-white rounded-[7px]':
            mode === 'edit',
        },
        className
      )}
      {...props}
    >
      <span>{mode === 'view' ? 'Edit' : 'Save Changes'}</span>
      <PencilIcon
        color="currentColor"
        className={cn('size-[18px] shrink-0', {
          hidden: mode === 'edit',
        })}
      />
    </Button>
  );
}
