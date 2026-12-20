import { Popup } from '@/components/shared/popup';
import { RouteDialog } from '@/components/shared/route-dialog';

/**
 * A page as a pop-up, for the routes under `app/@modal`. Give a title when the
 * page does not draw its own side panel.
 */
export function asPopup<P extends object>(Page: React.ComponentType<P>, title?: string) {
  return function PagePopup(props: P) {
    const page = <Page {...props} />;
    return <Popup>{title ? <RouteDialog title={title}>{page}</RouteDialog> : page}</Popup>;
  };
}
