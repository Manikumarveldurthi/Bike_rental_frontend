import { formatINR } from './money';

const num = (v) => (v === undefined || v === null || v === '' ? null : Number(v));
const clean = (n) => (Number.isInteger(n) ? String(n) : String(Number(n.toFixed(2))));

/**
 * FAQ answers that describe how THIS website actually behaves. Owner-set numbers (delivery charge, advance %, delivery radius, ...)
 * come from the server; anything the owner hasn't set is described without a number rather than guessed.
 */
export function buildFaqs(info = {}) {
  const advance = num(info.advancePercent);
  const delivery = num(info.deliveryCharge);
  const radius = num(info.maxRadiusKm);
  const tax = num(info.taxPercent);
  const window = num(info.paymentWindowMinutes) ?? 20;
  const buffer = num(info.bufferMinutes);
  const contact = [info.contactPhone, info.contactEmail].filter(Boolean).join(' · ');

  const payNow = advance == null || advance >= 100
    ? 'You pay the full amount online when you confirm: rental, delivery (if chosen), tax and the refundable deposit.'
    : `You pay ${clean(advance)}% of the total online when you confirm. The remaining balance is shown on the booking page as “Balance later”.`;

  return [
    {
      q: 'How do I book a bike?',
      a: `Enter your pickup and return date and time on the home page, pick a bike that is free for those dates, sign in or create a free account, fill in your details and press “Pay & confirm”. The bike is then reserved for you and you have about ${window} minutes to finish paying.`,
    },
    {
      q: 'How much do I pay online, and what is the deposit?',
      a: `${payNow} The deposit is listed separately in the price breakdown as refundable. Ask the shop about return timing if you are unsure.`,
    },
    {
      q: 'How is the rental price calculated?',
      a: `Rentals are billed in 24-hour blocks counted from your pickup time, and a part-block counts as a full day (minimum one day).${tax ? ` Tax of ${clean(tax)}% is added.` : ''} The full breakdown is shown before you pay, and the booking page tells you when returning a little earlier would save a day.`,
    },
    {
      q: 'Can you deliver the bike to my hotel?',
      a: `Yes. Tick “Deliver the bike to me”, search your hotel or drop a pin on the map. ${delivery != null ? (delivery > 0 ? `Delivery costs ${formatINR(delivery)}.` : 'Delivery is free.') : 'The delivery charge, if any, is shown in your price breakdown.'} ${radius != null ? `We deliver within ${clean(radius)} km of our shop, and the map tells you straight away whether your pin is inside that area.` : 'Delivery availability is confirmed when you pin your location.'} Prefer to collect it? Untick delivery and pick it up from the shop${info.address ? ` (${info.address})` : ''}.`,
    },
    {
      q: 'What documents should I carry?',
      a: 'Keep your original driving licence valid for two-wheelers and a photo ID ready; the shop may ask to see them when the bike is handed over. Visitors from abroad usually need their home licence together with an International Driving Permit.',
    },
    {
      q: 'Can I cancel a booking?',
      a: 'Until you pay, yes, for free: open My account → My bookings and cancel it, or simply leave it and the reservation is released automatically when the payment window ends. A booking that is already paid cannot be cancelled online; contact us and quote your booking reference, and any refund follows the shop’s cancellation policy.',
    },
    {
      q: 'My money was deducted but the booking is not confirmed. What now?',
      a: 'Payments are verified automatically, so confirmation normally takes a few seconds and the status page keeps checking. If it still shows pending, contact us with your booking reference. If a payment ever reaches us after the reservation has expired, it is flagged for a refund to you rather than silently kept.',
    },
    {
      q: 'How will I know my booking is confirmed?',
      a: 'The confirmation page shows your reference straight away, and the details are sent to your mobile number on WhatsApp and to your email. You also get reminders before delivery and return. Your bookings, payments and invoices are always available under My account.',
    },
    {
      q: 'Can two people book the same bike?',
      a: `No. Availability is checked live and the bike is locked for you when you confirm.${buffer ? ` We also keep a ${clean(buffer)}-minute gap between rentals so every bike is checked and ready.` : ''} Searching with dates shows only bikes that are genuinely free for them.`,
    },
    {
      q: 'What if I need the bike for longer, or return late?',
      a: 'Your return time is part of the booking and days are counted in 24-hour blocks from pickup. If you need more time, contact us before your return time so it can be arranged. Late-return charges are set by the shop, so please ask when you book.',
    },
    {
      q: 'Which payment methods can I use?',
      a: 'Payments are processed by Razorpay, which offers UPI, cards, net banking and wallets as enabled for this shop. We never see or store your card details.',
    },
    {
      q: 'How can I contact you?',
      a: contact ? `Reach us on ${contact}. Please keep your booking reference handy.` : 'Use the contact details in your booking confirmation message and keep your booking reference handy.',
    },
  ].map((f) => ({ ...f, a: f.a.replace(/\s+/g, ' ').trim() }));
}
