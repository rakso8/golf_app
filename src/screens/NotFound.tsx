import { PageHeader, Sheet } from '../components/ui.tsx';
import { navigate, paths } from '../lib/router.ts';

export function NotFound({ what = 'Rundan' }: { what?: string }) {
  return (
    <div className="screen">
      <PageHeader title="Hittades inte" />
      <Sheet>
        <div className="empty">{what} finns inte längre på den här enheten.</div>
        <div className="pad">
          <button type="button" className="btn secondary" onClick={() => navigate(paths.home)}>
            Till Hem
          </button>
        </div>
      </Sheet>
    </div>
  );
}
