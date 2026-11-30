import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { bookingRefund, cancelBooking, cancelPaidBooking, cancellationQuote, myBookings } from '../../api/account';
import { canCancelOnline, canTryPaidCancel, describeQuote, describeStatus } from '../../utils/bookings';
import { formatINR, formatWhen } from '../../utils/money';
import { downloadInvoice } from '../../utils/invoice';
import PriceBreakdown from '../Booking/PriceBreakdown';
import StatusPill from './StatusPill';
import ReviewBox from './ReviewBox';

const REFUND_LABEL = { REQUESTED: 'Refund started', PROCESSING: 'Refund started', PROCESSED: 'Refund sent', FAILED: 'Refund delayed - we are on it' };

function RefundNote({ reference }) {
  const { data } = useQuery({ queryKey: ['refund', reference], queryFn: () => bookingRefund(reference) });
  if (!data) return null;
  return <p className="text-sm font-medium text-ink/70">{REFUND_LABEL[data.status] ?? 'Refund started'}: {formatINR(data.amount)}{data.percent != null ? ` (${data.percent}%)` : ''}. Banks take 5-7 working days to show it.</p>;
}

export default function MyBookingsPage() {
  const qc = useQueryClient();
  const { data, isPending, error } = useQuery({ queryKey: ['my-bookings'], queryFn: myBookings });
  const [invBusy, setInvBusy] = useState('');
  const [invError, setInvError] = useState('');
  const getInv = async (ref) => { setInvError(''); setInvBusy(ref); try { await downloadInvoice(ref); } catch (e) { setInvError(e.message ?? 'Could not create the invoice.'); } finally { setInvBusy(''); } };
  const cancel = useMutation({ mutationFn: cancelBooking, onSuccess: () => qc.invalidateQueries({ queryKey: ['my-bookings'] }) });
  const [paidMsg, setPaidMsg] = useState('');
  const [paidBusy, setPaidBusy] = useState('');
  /** Paid booking: ask the server what the refund would be, let the customer confirm it, then cancel. */
  const cancelPaid = async (ref) => {
    setPaidMsg(''); setPaidBusy(ref);
    try {
      const q = await cancellationQuote(ref);
      if (!q.allowed) { setPaidMsg(q.message); return; }
      if (!window.confirm(describeQuote(q, formatINR))) return;
      await cancelPaidBooking(ref);
      qc.invalidateQueries({ queryKey: ['my-bookings'] });
      qc.invalidateQueries({ queryKey: ['refund', ref] });
    } catch (e) { setPaidMsg(e.message ?? 'Could not cancel. Please try again.'); } finally { setPaidBusy(''); }
  };
  if (isPending) return <div className="skeleton h-40 rounded-3xl" />;
  if (error) return <p role="alert" className="text-red-700">{error.message}</p>;
  return (
    <div className="space-y-4">
      <h1 className="font-display text-3xl font-extrabold">My bookings</h1>
      {invError && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700">{invError}</p>}
      {paidMsg && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700">{paidMsg}</p>}
      {cancel.error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700">{cancel.error.message}</p>}
      {data.length === 0 && <p className="text-ink/60">You have no bookings yet.</p>}
      {data.map((b) => {
        const s = describeStatus(b);
        return (
          <article key={b.reference} className="card card-hover p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div><p className="font-display text-lg font-bold">{b.bikeName}</p><p className="font-mono text-xs text-ink/60">{b.reference}</p></div>
              <StatusPill {...s} />
            </div>
            <p className="mt-2 text-sm text-ink/70">{formatWhen(b.pickup)} → {formatWhen(b.return)}</p>
            <p className="text-sm text-ink/70">{b.deliveryRequested ? `Delivery to ${b.deliveryAddress}` : 'Pickup from the shop'}</p>
            <p className="mt-2 font-display text-xl font-bold">{formatINR(b.quote.totalAmount)}</p>
            <details className="mt-3">
              <summary className="cursor-pointer text-sm font-semibold underline decoration-brand decoration-2 underline-offset-4">Price details</summary>
              <div className="mt-3 max-w-sm"><PriceBreakdown quote={b.quote} /></div>
            </details>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              {canCancelOnline(b) && (
                <button disabled={cancel.isPending} onClick={() => window.confirm('Cancel this unpaid booking?') && cancel.mutate(b.reference)}
                  className="btn btn-sm border-[1.5px] border-red-600 text-red-700 hover:bg-red-600 hover:text-white">Cancel booking</button>
              )}
              {(b.status === 'CONFIRMED' || b.status === 'COMPLETED') && (
                <button disabled={invBusy === b.reference} onClick={() => getInv(b.reference)} className="btn btn-outline btn-sm">{invBusy === b.reference ? 'Preparing…' : 'Download invoice'}</button>
              )}
              {canTryPaidCancel(b) && (
                <button disabled={paidBusy === b.reference} onClick={() => cancelPaid(b.reference)}
                  className="btn btn-sm border-[1.5px] border-red-600 text-red-700 hover:bg-red-600 hover:text-white">{paidBusy === b.reference ? 'Checking…' : 'Cancel booking'}</button>
              )}
              {b.status === 'CONFIRMED' && !canTryPaidCancel(b) && <p className="text-xs text-ink/50">To change or cancel this booking, please contact support.</p>}
              {b.status === 'CANCELLED' && <RefundNote reference={b.reference} />}
              {b.status === 'COMPLETED' && <ReviewBox reference={b.reference} />}
            </div>
          </article>
        );
      })}
    </div>
  );
}
