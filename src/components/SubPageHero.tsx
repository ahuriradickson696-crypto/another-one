import { type ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import { BackgroundCarousel } from '@/components/BackgroundCarousel';
import { FloatingParticles } from '@/components/FloatingParticles';

type Crumb = { label: string; path: string };

export function SubPageHero({
  eyebrow,
  title,
  subtitle,
  crumbs,
  children,
  images,
  compact = false,
}: {
  eyebrow: string;
  title: ReactNode;
  subtitle?: string;
  crumbs: Crumb[];
  children?: ReactNode;
  images?: string[];
  /** shorter banner, for app-like screens such as AVIU Learn */
  compact?: boolean;
}) {

  // Standard trail: Home › section › current page (Home is added if a page did not include it)
  const trail = crumbs[0]?.path === '/' ? crumbs : [{ label: 'Home', path: '/' }, ...crumbs];

  return (
    <section className={compact ? 'page-hero page-hero--compact' : 'page-hero'}>
      <BackgroundCarousel images={images} />
      <FloatingParticles count={12} orbs={false} />
      <div className="page-hero-inner">
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <ol className="breadcrumb-list">
            {trail.map((crumb, i) => {
              const last = i === trail.length - 1;
              return (
                <li key={`${crumb.path}-${i}`} className="breadcrumb-item">
                  {i > 0 && <ChevronRight size={12} aria-hidden="true" />}
                  {last ? (
                    <span className="breadcrumb-current" aria-current="page">{crumb.label}</span>
                  ) : (
                    <a href={crumb.path}>{crumb.label}</a>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>
        <div className="eyebrow" style={{ marginTop: '12px' }}>
          <span className="eyebrow-line" /> {eyebrow}
        </div>
        <h1>{title}</h1>
        {subtitle && <p className="page-hero-text">{subtitle}</p>}
        {children}
      </div>
      <div className="page-hero-deco" aria-hidden="true">
        <span className="deco-circle deco-1" />
        <span className="deco-circle deco-2" />
        <span className="deco-circle deco-3" />
      </div>
    </section>
  );
}
