import { LoadError } from '@/components/shared/load-error';
import { UnavailableNotice } from '@/components/shared/unavailable-notice';

export function EventsLoadError({
  unavailable,
  onRetry,
}: {
  unavailable: boolean;
  onRetry: () => void;
}) {
  if (unavailable) {
    return (
      <UnavailableNotice title="Events are not available">
        Events are not available for your account. Contact your church if you expected to see them.
      </UnavailableNotice>
    );
  }
  return <LoadError message="Events could not be loaded." onRetry={onRetry} />;
}
