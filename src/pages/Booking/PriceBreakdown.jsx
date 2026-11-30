import { formatINR } from '../../utils/money';

export default function PriceBreakdown({ quote }) {
  const rows = [
    [`Rental (${quote.billedDays} day${quote.billedDays > 1 ? 's' : ''})`, quote.rentalAmount],
    ['Delivery', quote.deliveryAmount],
    ['Discount', -quote.discountAmount],
    ['Tax', quote.taxAmount],
    ['Refundable deposit', quote.depositAmount],
  ].filter(([, v]) => Number(v) !== 0);
  return (
    <dl className="space-y-2.5 text-sm">
      {rows.map(([k, v]) => <div key={k} className="flex justify-between"><dt className="text-ink/60">{k}</dt><dd>{formatINR(v)}</dd></div>)}
      <div className="flex justify-between border-t border-line pt-3 font-display text-lg font-bold"><dt>Total</dt><dd>{formatINR(quote.totalAmount)}</dd></div>
      <div className="flex items-center justify-between rounded-xl bg-brand/25 px-3 py-2 font-semibold text-ink"><dt>Pay now</dt><dd className="font-bold">{formatINR(quote.advanceAmount)}</dd></div>
      {Number(quote.balanceAmount) > 0 && <div className="flex justify-between text-ink/60"><dt>Balance later</dt><dd>{formatINR(quote.balanceAmount)}</dd></div>}
    </dl>
  );
}
