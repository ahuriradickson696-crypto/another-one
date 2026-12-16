import { useState } from 'react';
import { ArrowRight, Calendar } from 'lucide-react';
import { newsItems } from '@/data/university';
import { PageHero } from '@/components/PageHero';
import { BackgroundCarousel } from '@/components/BackgroundCarousel';
import { pageImages } from '@/data/pageImages';

export function News() {
  const categories = ['All', ...Array.from(new Set(newsItems.map((n) => n.category)))];
  const [filter, setFilter] = useState('All');

  const filtered =
    filter === 'All' ? newsItems : newsItems.filter((n) => n.category === filter);

  return (
    <div className="page-content">
      <PageHero
        images={pageImages.news}
        eyebrow="News & stories"
        title={<>What's happening at <em>Avance</em></>}
        subtitle="Stay up to date with the latest announcements, events, and stories from across our campus. From research breakthroughs to student achievements, there is always something happening at Avance International University."
      />

      <section className="section-pad">
        <div className="news-filters">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`filter-chip ${filter === cat ? 'chip-active' : ''}`}
              aria-pressed={filter === cat}
              onClick={() => setFilter(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
        <div className="news-grid">
          {filtered.map((item) => (
            <article className="news-card news-card-clickable" key={item.id}>
              <div className="news-meta">
                <span className="news-category">{item.category}</span>
                <span className="news-date">
                  <Calendar size={12} aria-hidden="true" /> {item.date}
                </span>
              </div>
              <h3>
                {/* The whole card is clickable through this one link (see .card-link in index.css) */}
                <a className="card-link" href={`/news/${item.id}`}>{item.title}</a>
              </h3>
              <p>{item.excerpt}</p>
              <span className="text-link" aria-hidden="true">
                Read more <ArrowRight size={15} />
              </span>
            </article>
          ))}
        </div>
      </section>

      <section className="cta-section">
        <BackgroundCarousel images={pageImages.news} overlay={0.88} />
        <div>
          <div className="eyebrow eyebrow-light">
            <span className="eyebrow-line" /> Stay informed
          </div>
          <h2>Never miss a story.</h2>
          <p>Follow us on social media or check back regularly for the latest updates.</p>
        </div>
        <a className="button button-light" href="/contact">
          Get in touch <ArrowRight size={17} />
        </a>
      </section>

    </div>
  );
}
