import { Check } from 'lucide-react';

// Every line is a promise the product really keeps (see the booking flow and FAQ).
const items = [
  'Doorstep delivery',
  'Live availability',
  'Pay with UPI, card or net banking',
  'Updates on WhatsApp and email',
  'Transparent pricing',
  'Refundable deposit',
];

const Row = ({ hidden }) => (
  <ul className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
    {items.map((t) => (
      <li key={t} className="flex items-center gap-2.5 whitespace-nowrap px-6 text-sm font-semibold text-white/80">
        <span className="grid h-5 w-5 place-items-center rounded-full bg-brand text-ink"><Check size={12} strokeWidth={3} aria-hidden="true" /></span>
        {t}
      </li>
    ))}
  </ul>
);

/** Slow, looping strip of reassurances along the bottom of the hero. Pauses on hover. */
export default function TrustMarquee() {
  return (
    <div className="marquee relative overflow-hidden border-t border-white/10 bg-black/30 py-4 [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]">
      <div className="marquee-track"><Row /><Row hidden /></div>
    </div>
  );
}
