'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import CraftReveal from '@/app/components/CraftReveal';
import { Hero } from '@/app/components/Hero';
import ContentSection from '@/app/components/ContentSection';
import Preloader from '@/app/components/Preloader';
import ScrollRibbon from '@/app/components/ScrollRibbon';
import CTASection from '@/app/components/CTASection';
import TechStack from '@/app/components/TechStack';
import Footer from '@/app/components/Footer';
import DroneSpotlight from '@/app/components/DroneSpotlight';

const emptySubscribe = () => () => {};

export default function Home() {
  const [isLoading, setIsLoading] = useState(true);
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 2500);

    return () => clearTimeout(timer);
  }, []);

  if (!mounted) {
    return <div className="fixed inset-0 bg-white z-[9999]" />;
  }

  if (isLoading) {
    return <Preloader />;
  }

  return (
    <main className="w-full bg-black">
      <div
        className="pointer-events-none fixed inset-0 z-[9998] bg-repeat opacity-[0.04]"
        style={{ backgroundImage: "url('/assets/noise.png')", backgroundSize: "200px 200px" }}
      />
      {/* data-section markers feed the analytics drop-off chart. `display: contents`
          wrappers add no box, so layout and scroll animations are unaffected. */}
      <div data-section="hero" style={{ display: 'contents' }}>
        <Hero />
      </div>
      <ScrollRibbon />
      <div data-section="content" style={{ display: 'contents' }}>
        <ContentSection />
      </div>
      <div data-section="drone" style={{ display: 'contents' }}>
        <DroneSpotlight />
      </div>
      <div data-section="craft" style={{ display: 'contents' }}>
        <CraftReveal />
      </div>
      <div data-section="cta" style={{ display: 'contents' }}>
        <CTASection />
      </div>
      <div data-section="techstack" style={{ display: 'contents' }}>
        <TechStack />
      </div>
      <div data-section="footer" style={{ display: 'contents' }}>
        <Footer />
      </div>
    </main>
  );
}
