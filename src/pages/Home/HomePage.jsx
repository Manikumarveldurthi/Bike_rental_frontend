import { motion, useScroll, useTransform } from 'motion/react';
import { fadeUp, stagger } from '../../components/animations/variants';
import BookingSearch from '../../components/booking/BookingSearch';
import HomeSections from '../../components/home/HomeSections';
import FeaturedBikes from '../../components/home/FeaturedBikes';
import HeroScene from '../../components/home/HeroScene';
import TrustMarquee from '../../components/home/TrustMarquee';

const words = ['Ride', 'the', 'coast.'];

export default function HomePage() {
  const { scrollY } = useScroll();
  const sceneY = useTransform(scrollY, [0, 500], [0, 60]);    // parallax (transform only)
  const glowY = useTransform(scrollY, [0, 500], [0, -70]);

  return (
    <>
    <section className="on-dark relative isolate overflow-hidden bg-ink text-white">
      <motion.div style={{ y: glowY }} aria-hidden="true"
        className="absolute -left-40 -top-40 -z-10 h-[34rem] w-[34rem] rounded-full bg-brand/15 blur-3xl" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 opacity-[0.5] [background-image:radial-gradient(rgba(255,255,255,0.09)_1px,transparent_1px)] [background-size:26px_26px] [mask-image:linear-gradient(180deg,#000,transparent_85%)]" />

      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 pb-10 pt-12 sm:px-6 sm:pt-20 lg:grid-cols-12">
        <motion.div className="lg:col-span-7" variants={stagger(0.12)} initial="hidden" animate="show">
          <motion.p variants={fadeUp} className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-sm font-medium text-white/80">
            <span className="h-2 w-2 animate-pulse rounded-full bg-brand" aria-hidden="true" />
            Pondicherry · Doorstep delivery
          </motion.p>
          <h1 className="font-display text-[3.4rem] font-extrabold leading-[1.02] sm:text-7xl lg:text-[5.5rem]" aria-label="Ride the coast.">
            {words.map((w, i) => (
              <span key={w} className="mr-4 inline-block overflow-hidden pb-2 align-bottom">
                <motion.span className={`inline-block ${i === 2 ? 'text-brand' : ''}`}
                  initial={{ y: '110%' }} animate={{ y: 0 }}
                  transition={{ delay: 0.15 + i * 0.12, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}>
                  {w}
                </motion.span>
              </span>
            ))}
          </h1>
          <motion.p variants={fadeUp} className="mt-5 max-w-xl text-lg leading-relaxed text-white/70 sm:text-xl">
            Pick your dates, choose a bike, and we bring it to your hotel.
          </motion.p>
        </motion.div>

        <motion.div style={{ y: sceneY }} className="lg:col-span-5"
          initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.3, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}>
          <HeroScene />
        </motion.div>
      </div>

      <div className="mx-auto max-w-7xl px-4 pb-14 sm:px-6"><BookingSearch /></div>
      <TrustMarquee />
    </section>
    <FeaturedBikes />
    <HomeSections />
    </>
  );
}
