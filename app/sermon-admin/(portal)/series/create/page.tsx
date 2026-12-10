import { SeriesForm, SeriesSheet } from '@/components/sermon-admin/series-form';

/** Add new sermon series (Figma sermon-admin portal). */
export default function SermonAdminAddSeriesPage() {
  return (
    <SeriesSheet title="Add Series" heading="Add New Series" intro="Create a new sermon series.">
      <SeriesForm />
    </SeriesSheet>
  );
}
