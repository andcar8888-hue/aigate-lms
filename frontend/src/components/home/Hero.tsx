import { SplineScene } from '@/components/ui/splite';
import { Card } from '@/components/ui/card';
import { Spotlight } from '@/components/ui/spotlight';
import HeroParticles from './HeroParticles';

export default function Hero() {
  return (
    <Card className="relative min-h-screen w-full overflow-hidden rounded-none border-0 bg-brand-950 md:h-screen">
      <Spotlight className="-top-40 left-0 md:-top-20 md:left-60" />
      <HeroParticles />

      <div className="flex h-full flex-col md:flex-row md:items-center">
        <div className="relative z-10 flex-1 px-6 py-16 sm:px-10 md:px-16 md:py-8">
          <span className="inline-block w-fit rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-accent-300">
            Limited Launch Offer — Rs. 5,500 → Rs. 4,000
          </span>
          <h1 className="mt-4 max-w-xl bg-gradient-to-b from-white to-emerald-200 bg-clip-text text-3xl font-bold leading-tight text-transparent sm:text-4xl md:text-5xl">
            Facebook, TikTok &amp; AI වලින් ඉගෙනගෙන Earn කරන්න හැමදේම එකම තැනක.
          </h1>
          <p className="mt-5 max-w-xl text-base text-emerald-100/80 sm:text-lg">
            Facebook Monetization, TikTok Monetization, legitimate UK TikTok setup, AI Video
            Creation සහ Sinhala-speaking consistent AI characters — මුල ඉඳන් step by step
            සිංහලෙන් ඉගෙනගන්න. වෙන වෙනම courses ගන්න ඕන නෑ. AI Gate Academy එකෙන් complete
            system එකම ලැබෙනවා.
          </p>
          <div className="mt-8">
            <a
              href="#courses"
              className="inline-flex items-center rounded-md bg-white px-6 py-3 text-sm font-semibold text-brand-900 transition-colors hover:bg-brand-50"
            >
              Courses බලන්න
            </a>
          </div>
        </div>

        <div className="relative h-72 w-full sm:h-96 md:h-full md:flex-1">
          <SplineScene
            scene="https://prod.spline.design/kZDDjO5HuC9GJUM2/scene.splinecode"
            className="h-full w-full"
          />
        </div>
      </div>
    </Card>
  );
}
