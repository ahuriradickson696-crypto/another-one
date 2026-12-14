import { Slideshow } from '@/components/Slideshow';
import { heroImages } from '@/data/heroImages';

export function BackgroundCarousel({
  overlay = 0.82,
}: {
  images?: string[];
  interval?: number;
  overlay?: number;
}) {
  return (
    <Slideshow
      images={heroImages}
      className="bg-carousel"
      slideClass="bg-carousel-slide"
      overlayClass="bg-carousel-overlay"
      overlay={`linear-gradient(135deg, rgba(45,20,84,${overlay}), rgba(76,37,133,${overlay}))`}
    />
  );
}
