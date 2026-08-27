import '../App.css';

export type SkeletonPage = 'home' | 'planner' | 'athlete' | 'mental';

interface PageSkeletonProps {
  page?: SkeletonPage;
  compact?: boolean;
  label?: string;
}

const cardCounts: Record<SkeletonPage, number> = {
  home: 4,
  planner: 3,
  athlete: 4,
  mental: 5,
};

function SkeletonLine({ width = '100%' }: { width?: string }) {
  return <span className="skeleton-block skeleton-line" style={{ width }} />;
}

function PageSkeleton({
  page = 'home',
  compact = false,
  label = 'Loading page content',
}: PageSkeletonProps) {
  if (compact) {
    return (
      <div className="skeleton-compact" role="status" aria-live="polite" aria-label={label}>
        <span className="sr-only">{label}</span>
        <div className="skeleton-compact-header">
          <span className="skeleton-block skeleton-avatar" />
          <div className="skeleton-copy">
            <SkeletonLine width="42%" />
            <SkeletonLine width="68%" />
          </div>
        </div>
        <div className="skeleton-form-grid">
          <span className="skeleton-block skeleton-field" />
          <span className="skeleton-block skeleton-field" />
          <span className="skeleton-block skeleton-field" />
          <span className="skeleton-block skeleton-field" />
        </div>
      </div>
    );
  }

  return (
    <div className={`page-skeleton page-skeleton-${page}`} role="status" aria-live="polite" aria-label={label}>
      <span className="sr-only">{label}</span>

      <section className="skeleton-hero">
        <div className="skeleton-copy">
          <span className="skeleton-block skeleton-kicker" />
          <SkeletonLine width="54%" />
          <SkeletonLine width="82%" />
          <SkeletonLine width="66%" />
        </div>
        <span className="skeleton-block skeleton-hero-art" />
      </section>

      {page === 'athlete' && (
        <div className="skeleton-tabs" aria-hidden="true">
          <span className="skeleton-block" />
          <span className="skeleton-block" />
        </div>
      )}

      <section className="skeleton-card-grid" aria-hidden="true">
        {Array.from({ length: cardCounts[page] }, (_, index) => (
          <div className="skeleton-card" key={index}>
            <span className="skeleton-block skeleton-card-icon" />
            <SkeletonLine width={`${54 + (index % 3) * 10}%`} />
            <SkeletonLine width="100%" />
            <SkeletonLine width="76%" />
            <span className="skeleton-block skeleton-button" />
          </div>
        ))}
      </section>
    </div>
  );
}

export default PageSkeleton;
