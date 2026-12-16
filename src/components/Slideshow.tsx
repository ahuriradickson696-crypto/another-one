import { useEffect, useState } from 'react';

/**
 * Cross-fading background slideshow. Only the slide on screen and the next one are given an
 * image, so the browser downloads one photo at a time instead of the whole set up front.
 * Visitors who ask for reduced motion see the first photo only.
 */
export function Slideshow({
  images,
  className,
  slideClass,
  overlayClass,
  overlay,
  interval = 6000,
}: {
  images: string[];
  className: string;
  slideClass: string;
  overlayClass: string;
  overlay: string;
  interval?: number;
}) {
  const [index, setIndex] = useState(0);
  // slides that have had their image requested; once loaded they stay cached
  const [loaded, setLoaded] = useState<Set<number>>(() => new Set([0, 1]));

  useEffect(() => {
    if (images.length <= 1) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % images.length), interval);
    return () => window.clearInterval(id);
  }, [images.length, interval]);

  // start fetching the following photo while the current one is on screen
  useEffect(() => {
    if (images.length === 0) return;
    const next = (index + 1) % images.length;
    setLoaded((s) => (s.has(index) && s.has(next) ? s : new Set(s).add(index).add(next)));
  }, [index, images.length]);

  if (images.length === 0) return null;

  return (
    <div className={className} aria-hidden="true" style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
      {images.map((src, n) => (
        <div
          key={src}
          className={`${slideClass} ${n === index ? 'is-active' : ''}`}
          style={{
            backgroundImage: loaded.has(n) ? `url(${src})` : undefined,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            position: 'absolute',
            inset: 0,
            opacity: n === index ? 1 : 0,
            transition: 'opacity 1.2s ease',
          }}
        />
      ))}
      <div className={overlayClass} style={{ position: 'absolute', inset: 0, background: overlay }} />
    </div>
  );
}
