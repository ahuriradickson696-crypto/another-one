import { useEffect } from 'react';
import { ArrowRight } from 'lucide-react';
import { useRouter } from '@/router/Router';
import { SubPageHero } from '@/components/SubPageHero';

export function NotFound() {
  const { path } = useRouter();

  // Tell search engines not to list this address
  useEffect(() => {
    const m = document.createElement('meta');
    m.name = 'robots';
    m.content = 'noindex';
    document.head.appendChild(m);
    return () => m.remove();
  }, []);

  const links = [
    { label: 'Programmes', path: '/programmes' },
    { label: 'How to apply', path: '/admissions/how-to-apply' },
    { label: 'Fees & payment', path: '/fees' },
    { label: 'News', path: '/news' },
    { label: 'Contact us', path: '/contact' },
  ];

  return (
    <div className="page-content">
      {/* Same hero as every other page, so the header sits on a dark background and stays readable */}
      <SubPageHero
        eyebrow="Error 404"
        title={<>Page <em>not found.</em></>}
        crumbs={[{ label: 'Home', path: '/' }, { label: 'Page not found', path: path }]}
      />
      <section className="section-pad not-found">
        <p>
          We couldn’t find <code>{path}</code>. It may have moved, or the address may have a typo.
          Try one of these instead, or use the search icon at the top of the page.
        </p>
        <div className="not-found-actions">
          <a className="button button-primary" href="/">
            Back to home <ArrowRight size={16} />
          </a>
        </div>
        <ul className="not-found-links">
          {links.map((l) => (
            <li key={l.path}>
              <a href={l.path}>{l.label}</a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
