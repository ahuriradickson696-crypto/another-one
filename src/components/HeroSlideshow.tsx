import { Slideshow } from '@/components/Slideshow';
import { heroImages } from '@/data/heroImages';

export function HeroSlideshow() {
  return (
    <Slideshow
      images={heroImages}
      className="hero-slideshow"
      slideClass="hero-slide"
      overlayClass="hero-overlay"
      overlay="linear-gradient(135deg, rgba(43,14,70,0.45), rgba(66,22,105,0.45))"
    />
  );
}
