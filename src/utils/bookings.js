const IN_PROGRESS = ['DELIVERED', 'RENTAL_ACTIVE', 'RETURN_PENDING'];
const NOT_YET_DELIVERED = ['CONFIRMED', 'ASSIGNED', 'OUT_FOR_DELIVERY', 'FAILED_DELIVERY'];

/** Customer-friendly status text + tone. Internal workflow names never reach the customer. */
export function describeStatus(b, now = new Date()) {
  if (b.status === 'CANCELLED' || b.status === 'REJECTED') return { label: 'Cancelled', tone: 'red' };
  if (b.status === 'COMPLETED') return { label: 'Completed', tone: 'grey' };
  if (b.status === 'PENDING_PAYMENT') {
    return new Date(b.paymentDueBy) > now ? { label: 'Awaiting payment', tone: 'amber' } : { label: 'Expired', tone: 'grey' };
  }
  const map = {
    CONFIRMED: ['Confirmed', 'green'], ASSIGNED: ['Preparing your bike', 'green'], OUT_FOR_DELIVERY: ['On the way', 'amber'],
    FAILED_DELIVERY: ['Delivery rescheduling', 'amber'], DELIVERED: ['Rental active', 'green'], RENTAL_ACTIVE: ['Rental active', 'green'],
    RETURN_PENDING: ['Return due', 'amber'], RETURNED: ['Returned', 'grey'],
  };
  const [label, tone] = map[b.fulfilmentStatus] ?? ['Confirmed', 'green'];
  return { label, tone };
}

export function summarize(bookings, now = new Date()) {
  const paid = bookings.filter((b) => b.status === 'CONFIRMED' || b.status === 'COMPLETED');
  const active = paid.find((b) => b.status === 'CONFIRMED' && IN_PROGRESS.includes(b.fulfilmentStatus)) ?? null;
  const upcoming = paid
    .filter((b) => b.status === 'CONFIRMED' && NOT_YET_DELIVERED.includes(b.fulfilmentStatus))
    .sort((a, b) => new Date(a.pickup) - new Date(b.pickup))[0] ?? null;
  const pending = bookings.filter((b) => b.status === 'PENDING_PAYMENT' && new Date(b.paymentDueBy) > now);
  return { active, upcoming, pending, total: paid.length, completed: paid.filter((b) => b.status === 'COMPLETED').length };
}

export function canCancelOnline(b, now = new Date()) {
  return b.status === 'PENDING_PAYMENT' && new Date(b.paymentDueBy) > now;
}

/** A paid booking that has not gone out for delivery. Whether the owner allows self-service is decided by the server (cancellation-quote). */
export function canTryPaidCancel(b, now = new Date()) {
  return b.status === 'CONFIRMED' && b.fulfilmentStatus === 'CONFIRMED' && new Date(b.pickup) > now;
}

/** Plain-language refund sentence for the confirm dialog / result. */
export function describeQuote(q, formatINR) {
  if (!q.allowed) return q.message;
  if (q.paidAmount <= 0) return 'Cancel this booking?';
  if (q.refundAmount <= 0) return `You paid ${formatINR(q.paidAmount)}. Cancelling now is too close to pickup, so no refund applies. Cancel anyway?`;
  return `You paid ${formatINR(q.paidAmount)}. You will get ${formatINR(q.refundAmount)} back (${q.refundPercent}%) to your original payment method. Cancel this booking?`;
}
