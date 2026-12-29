import { LandingCta } from '../../components/landing/LandingCta';
import { LandingFeatures } from '../../components/landing/LandingFeatures';
import { LandingFooter } from '../../components/landing/LandingFooter';
import { LandingHeader } from '../../components/landing/LandingHeader';
import { LandingHero } from '../../components/landing/LandingHero';

export default function LandingPage() {
  return (
    <>
      <LandingHeader />
      <main>
        <LandingHero />
        <LandingFeatures />
        <LandingCta />
      </main>
      <LandingFooter />
    </>
  );
}
