import { Slideshow } from '@/components/Slideshow';
import { heroImages } from '@/data/heroImages';

export function HeroSlideshow() {
  return (
    <Slideshow
      images={heroImages}
      className="hero-slideshow"
      slideClass="hero-slide"
      overlayClass="hero-overlay"
      overlay="linear-gradient(135deg, rgba(45,20,84,0.45), rgba(76,37,133,0.45))"
    />
  );
}
