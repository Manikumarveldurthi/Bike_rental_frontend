import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, Bike, CalendarSearch, ChevronDown, CreditCard, Truck, ShieldCheck, Wallet, Headset, MapPinned, Timer } from 'lucide-react';
import { Section, Item, fadeUp } from './Reveal';
import RideGuide from './RideGuide';
import { usePublicInfo } from '../../api/info';
import { buildFaqs } from '../../utils/faq';

const steps = [
  { icon: CalendarSearch, t: 'Pick your dates', d: 'See only bikes that are genuinely free for your slot.' },
  { icon: CreditCard, t: 'Book securely', d: 'Pay online with UPI, card or net banking. Prices are confirmed by our server, never guessed.' },
  { icon: Truck, t: 'We deliver', d: 'Your bike arrives at your hotel or chosen spot, or collect it from our shop.' },
];
const reasons = [
  { icon: ShieldCheck, t: 'No double bookings', d: 'Availability is checked live and the bike is locked for you the moment you confirm.' },
  { icon: Wallet, t: 'Transparent pricing', d: 'Full breakdown before payment: rental, delivery, tax and refundable deposit.' },
  { icon: MapPinned, t: 'Know before you pay', d: 'Drop a pin and see instantly whether we deliver to you, so there are no surprises at checkout.' },
  { icon: Timer, t: 'Smart savings tips', d: 'Running a few hours past a 24-hour block? We tell you when returning earlier saves a day.' },
  { icon: Headset, t: 'WhatsApp updates', d: 'Booking confirmation and reminders land on your phone and email.' },
];

const Step = ({ icon: Icon, t, d, n }) => (
  <Item variants={fadeUp} className="card card-hover group relative z-10 overflow-hidden p-7">
    <span aria-hidden="true" className="absolute right-6 top-4 font-display text-6xl font-extrabold text-ink/[0.06] transition-colors duration-300 group-hover:text-brand">{n}</span>
    <span className="grid h-14 w-14 place-items-center rounded-2xl bg-brand text-ink transition-all duration-300 group-hover:-rotate-6 group-hover:scale-110 group-hover:bg-ink group-hover:text-brand"><Icon size={26} aria-hidden="true" /></span>
    <h3 className="mt-5 font-display text-xl font-bold">{t}</h3>
    <p className="mt-2 text-[0.95rem] leading-relaxed text-ink/60">{d}</p>
  </Item>
);

const Reason = ({ icon: Icon, t, d, big }) => (
  <Item variants={fadeUp} className={`group rounded-3xl border border-white/10 bg-white/[0.04] p-7 transition-all duration-300 hover:-translate-y-1 hover:border-brand/60 hover:bg-white/[0.08] ${big ? 'md:col-span-2 lg:p-9' : ''}`}>
    <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand text-ink transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6"><Icon size={24} aria-hidden="true" /></span>
    <h3 className={`mt-5 font-display font-bold ${big ? 'text-2xl sm:text-3xl' : 'text-xl'}`}>{t}</h3>
    <p className={`mt-2 leading-relaxed text-white/60 ${big ? 'max-w-lg text-base sm:text-lg' : 'text-[0.95rem]'}`}>{d}</p>
  </Item>
);

function Cta() {
  return (
    <section className="px-4 pb-20 sm:px-6 sm:pb-28">
      <motion.div
        initial={{ opacity: 0, y: 28 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] bg-brand px-7 py-14 text-ink sm:px-14 sm:py-20"
      >
        <Bike aria-hidden="true" strokeWidth={1} className="absolute -bottom-10 -right-6 h-72 w-72 -rotate-6 text-ink/10 sm:h-96 sm:w-96" />
        <div className="relative max-w-xl">
          <h2 className="font-display text-4xl font-extrabold leading-tight sm:text-6xl">Ready to ride?</h2>
          <p className="mt-4 text-lg font-medium text-ink/70">Pick your dates, see which bikes are free, and book in minutes.</p>
          <Link to="/bikes" className="btn btn-dark btn-lg mt-8">Browse bikes <ArrowRight size={18} className="btn-arrow" aria-hidden="true" /></Link>
        </div>
      </motion.div>
    </section>
  );
}

export default function HomeSections() {
  const faqs = buildFaqs(usePublicInfo());
  return (
    <>
      <Section id="how-it-works" title="How renting works" sub="Three simple steps from search to ride.">
        <div className="relative mt-12">
          <div aria-hidden="true" className="absolute left-[16%] right-[16%] top-[3.5rem] hidden border-t-2 border-dashed border-ink/15 md:block" />
          <div className="grid gap-5 md:grid-cols-3 md:gap-10">{steps.map((s, i) => <Step key={s.t} {...s} n={i + 1} />)}</div>
        </div>
      </Section>
      <Section title="Built for travellers" sub="Everything you need to book with confidence." dark>
        <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {reasons.map((s, i) => <Reason key={s.t} {...s} big={i === 0} />)}
        </div>
      </Section>
      <Section id="rides" title="Popular rides from Pondicherry" sub="Easy routes to start with, all within reach of a single day.">
        <RideGuide />
      </Section>
      <Section id="faq" title="Good to know" sub="Quick answers before you book.">
        <div className="faq mt-10 divide-y divide-line overflow-hidden rounded-3xl border border-line bg-white shadow-card">
          {faqs.map((f) => (
            <details key={f.q} className="group transition-colors open:bg-brand/[0.07]">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-6 py-5 text-base font-semibold transition-colors hover:bg-black/[0.03]">
                {f.q}
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-surface transition-all duration-300 group-open:rotate-180 group-open:bg-brand">
                  <ChevronDown size={18} aria-hidden="true" />
                </span>
              </summary>
              <p className="faq-body px-6 pb-6 pr-14 text-[0.95rem] leading-relaxed text-ink/70">{f.a}</p>
            </details>
          ))}
        </div>
      </Section>
      <Cta />
    </>
  );
}
