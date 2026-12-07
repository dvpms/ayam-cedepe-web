import { FaqSection } from '@/components/sections/FaqSection';
import { HeroSection } from '@/components/sections/HeroSection';
import { LocationSection } from '@/components/sections/LocationSection';

export default function HomePage() {
  return (
    <main className="flex-1">
      <HeroSection />
      <LocationSection />
      <FaqSection />
    </main>
  );
}
