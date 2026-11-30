import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Check, Clock, IdCard, Lightbulb } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { bookingSchema } from '../../validations/booking';
import { cancelBooking, createBooking, createHold, createOrder, getQuote, verifyPayment } from '../../api/booking';
import { usePublicInfo } from '../../api/info';
import { loadRazorpay } from '../../utils/razorpay';
import { formatINR, formatWhen } from '../../utils/money';
import { deliveryVerdict } from '../../utils/geo';
import { savingTip } from '../../utils/pricingTips';
import { uuid } from '../../utils/uuid';
import TextField from '../../components/forms/TextField';
import LocationPicker from '../../components/booking/LocationPicker';
import PriceBreakdown from './PriceBreakdown';

// Errors after which the old idempotency keys would just replay a dead hold/booking, so the next click starts fresh.
const RESET_KEYS = ['HOLD_EXPIRED', 'NO_BIKE_AVAILABLE', 'SLOT_UNAVAILABLE', 'PAYMENT_WINDOW_EXPIRED', 'INVALID_STATE', 'BOOKING_NOT_FOUND', 'HOLD_NOT_FOUND'];
// OUT_OF_SERVICE_AREA / PIN_REQUIRED are raised before any reservation, so the same idempotency keys stay valid on retry.
const fresh = () => ({ keys: { hold: uuid(), booking: uuid() }, sig: null, reference: null });
const STEPS = ['Dates', 'Bike', 'Your details', 'Pay'];

function Steps() {
  return (
    <ol className="mb-8 flex flex-wrap items-center gap-2 text-xs font-semibold sm:text-sm" aria-label="Booking progress">
      {STEPS.map((s, i) => (
        <li key={s} className="flex items-center gap-2" aria-current={i === 2 ? 'step' : undefined}>
          <span className={`grid h-7 w-7 place-items-center rounded-full ${i < 2 ? 'bg-emerald-500 text-white' : i === 2 ? 'bg-brand text-ink ring-4 ring-brand/30' : 'bg-ink/10 text-ink/50'}`}>
            {i < 2 ? <Check size={14} aria-hidden="true" /> : i + 1}
          </span>
          <span className={i === 2 ? 'font-bold text-ink' : 'text-ink/50'}>{s}</span>
          {i < STEPS.length - 1 && <span className="h-0.5 w-4 rounded-full bg-ink/15 sm:w-8" aria-hidden="true" />}
        </li>
      ))}
    </ol>
  );
}

function useCountdown(dueBy) {
  const [left, setLeft] = useState(null);
  useEffect(() => {
    if (!dueBy) { setLeft(null); return undefined; }
    const tick = () => setLeft(Math.max(0, new Date(dueBy) - Date.now()));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [dueBy]);
  return left;
}
const mmss = (ms) => `${String(Math.floor(ms / 60000)).padStart(2, '0')}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, '0')}`;

export default function BookingPage() {
  const { id } = useParams();
  const [sp] = useSearchParams();
  const pickup = sp.get('pickup');
  const ret = sp.get('return');
  const { user } = useAuth();
  const navigate = useNavigate();
  const info = usePublicInfo();
  const attempt = useRef(fresh());          // reused on retries => safe against double clicks / flaky networks
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [dueBy, setDueBy] = useState(null);
  const left = useCountdown(dueBy);
  const [applied, setApplied] = useState(null);          // coupon code the server accepted for this booking
  const [couponInput, setCouponInput] = useState('');
  const [couponMsg, setCouponMsg] = useState('');
  const [couponBusy, setCouponBusy] = useState(false);

  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm({
    resolver: zodResolver(bookingSchema),
    defaultValues: { fullName: user.fullName ?? '', email: user.email ?? '', phone: user.phone ?? '', deliveryRequested: true, address: sp.get('location') ?? '', lat: null, lng: null, instructions: '' },
  });
  register('address');                       // set by LocationPicker, validated by the schema
  const loc = { address: watch('address') ?? '', lat: watch('lat') ?? null, lng: watch('lng') ?? null };
  const setLoc = (n) => { setValue('address', n.address ?? '', { shouldValidate: true }); setValue('lat', n.lat ?? null); setValue('lng', n.lng ?? null); };
  const delivery = watch('deliveryRequested');

  const quote = useQuery({
    queryKey: ['quote', id, pickup, ret, delivery, applied],
    queryFn: () => getQuote({ modelId: Number(id), pickup, return: ret, delivery, ...(applied ? { couponCode: applied } : {}) }),
    enabled: Boolean(pickup && ret),
    retry: false,
  });

  // The server decides whether a coupon is valid and how much it takes off; the browser only sends the code.
  const applyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    setCouponBusy(true); setCouponMsg('');
    try {
      const q = await getQuote({ modelId: Number(id), pickup, return: ret, delivery, couponCode: code });
      setApplied(code);
      setCouponMsg(`You save ${formatINR(q.discountAmount)}.`);
    } catch (e) {
      setCouponMsg(e.message ?? 'Could not apply this coupon.');
    } finally { setCouponBusy(false); }
  };
  const removeCoupon = () => { setApplied(null); setCouponInput(''); setCouponMsg(''); };

  // The server frees an unpaid reservation by itself; mirror that here so the next click reserves again.
  useEffect(() => {
    if (left === 0) {
      attempt.current = fresh();
      setDueBy(null);
      setBusy(false);
      setError('Your reservation time ran out. Press “Pay & confirm” to reserve the bike again.');
    }
  }, [left]);

  const onSubmit = async (v) => {
    setError('');
    // Same rule the server enforces, checked first so nobody reaches the payment window and then gets refused.
    if (v.deliveryRequested) {
      const verdict = deliveryVerdict({ lat: v.lat, lng: v.lng }, info);
      if (verdict.needsPin) { setError('Please drop a pin on the map so we can check that we deliver to your location.'); return; }
      if (verdict.restricted && !verdict.inside) {
        setError(`That location is ${verdict.distance.toFixed(1)} km from our shop and we deliver within ${verdict.radius} km. Move the pin, or untick delivery to collect from the shop.`);
        return;
      }
    }
    setBusy(true);
    try {
      const sig = JSON.stringify([v.fullName.trim(), v.phone, v.email.trim(), v.deliveryRequested, v.address?.trim(), v.lat, v.lng, v.instructions?.trim(), applied]);
      if (attempt.current.reference && attempt.current.sig !== sig) {
        // Details changed after an earlier attempt: release that unpaid reservation first, otherwise the old booking is replayed
        // and our own hold could block the only bike of this model.
        const old = attempt.current.reference;
        try { await cancelBooking(old); } catch (e) {
          if (e.code === 'CANCELLATION_REQUIRES_REVIEW') { navigate(`/booking/success/${old}`, { replace: true }); return; }   // it was already paid
        }
        attempt.current = fresh();
        setDueBy(null);
      }
      const { keys } = attempt.current;
      const hold = await createHold({ modelId: Number(id), pickup, return: ret }, keys.hold);
      const booking = await createBooking({
        holdId: hold.holdId, fullName: v.fullName.trim(), phone: v.phone, email: v.email.trim(), deliveryRequested: v.deliveryRequested,
        delivery: v.deliveryRequested ? { address: v.address.trim(), lat: v.lat ?? null, lng: v.lng ?? null, instructions: v.instructions?.trim() || null } : null,
        ...(applied ? { couponCode: applied } : {}),
      }, keys.booking);
      attempt.current.sig = sig;
      attempt.current.reference = booking.reference;
      setDueBy(booking.paymentDueBy);

      const order = await createOrder(booking.reference);
      await loadRazorpay();
      const rz = new window.Razorpay({
        key: order.keyId, amount: order.amountPaise, currency: order.currency, order_id: order.orderId,
        name: 'Pondy Rides', description: `Booking ${booking.reference}`,
        prefill: { name: v.fullName, email: v.email, contact: v.phone },
        theme: { color: '#FFD100' },
        handler: async (r) => {
          try {
            await verifyPayment({ orderId: r.razorpay_order_id, paymentId: r.razorpay_payment_id, signature: r.razorpay_signature });
            navigate(`/booking/success/${booking.reference}`, { replace: true });
          } catch (e) {
            if (e.code === 'INVALID_SIGNATURE') {
              setError(`We could not verify that payment. If money was deducted, contact us with booking reference ${booking.reference}.`);
              setBusy(false);
              return;
            }
            // Money may already be with us (e.g. network dropped after paying): the status page keeps checking instead of leaving the customer guessing.
            navigate(`/booking/success/${booking.reference}`, { replace: true, state: { problem: e.message } });
          }
        },
        modal: { ondismiss: () => setBusy(false) },
      });
      rz.on('payment.failed', (r) => {
        setError(r?.error?.description ? `Payment failed: ${r.error.description}. You can try again.` : 'Payment failed. You can try again.');
        setBusy(false);
      });
      rz.open();
    } catch (e) {
      if (e.code === 'COUPON_INVALID') { setApplied(null); setCouponMsg(e.message); }   // e.g. someone took the last use while this customer was typing
      if (RESET_KEYS.includes(e.code)) { attempt.current = fresh(); setDueBy(null); }
      setError(e.message ?? 'Something went wrong. Please try again.');
      setBusy(false);
    }
  };
  const onInvalid = () => setError('Please check the highlighted fields and try again.');

  if (!pickup || !ret) {
    return <p className="p-10 text-center">Choose your dates first. <Link to="/" className="font-semibold underline">Go to search</Link></p>;
  }
  const tip = quote.data ? savingTip(pickup, ret, quote.data) : null;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <Steps />
      <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
        <form onSubmit={handleSubmit(onSubmit, onInvalid)} noValidate className="space-y-1">
          <h1 className="font-display text-3xl font-extrabold sm:text-4xl">Confirm your booking</h1>
          <p className="pb-4 text-sm text-ink/60">{formatWhen(pickup)} → {formatWhen(ret)}</p>
          <TextField label="Full name" name="fullName" register={register} error={errors.fullName?.message} autoComplete="name" />
          <TextField label="Mobile number" name="phone" inputMode="numeric" register={register} error={errors.phone?.message} autoComplete="tel-national" />
          <TextField label="Email" name="email" type="email" register={register} error={errors.email?.message} autoComplete="email" />
          <label className="flex cursor-pointer items-center gap-3 rounded-2xl bg-surface px-4 py-3 text-sm font-semibold transition hover:bg-[#e9e9e5]">
            <input type="checkbox" className="h-5 w-5 accent-black" {...register('deliveryRequested')} /> Deliver the bike to me
          </label>
          {!delivery && <p className="pb-2 text-sm text-ink/60">You will collect the bike from our shop{info?.address ? `: ${info.address}` : ''}.</p>}
          {delivery && (
            <>
              <LocationPicker value={loc} onChange={setLoc} error={errors.address?.message} info={info} />
              <TextField label="Instructions (optional)" name="instructions" register={register} error={errors.instructions?.message} />
            </>
          )}
          <p className="flex items-start gap-2 rounded-2xl bg-ink/5 p-3.5 text-xs text-ink/70">
            <IdCard size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            Keep your original driving licence and a photo ID ready. The shop may ask to see them when the bike is handed over.
          </p>

          <div className="mt-3 rounded-2xl bg-surface p-3.5">
            <label htmlFor="coupon" className="text-sm font-semibold">Coupon code</label>
            {applied ? (
              <div className="mt-2 flex items-center justify-between gap-3 text-sm">
                <span className="font-semibold text-emerald-700">{applied} applied</span>
                <button type="button" onClick={removeCoupon} className="font-semibold underline">Remove</button>
              </div>
            ) : (
              <div className="mt-2 flex gap-2">
                <input id="coupon" value={couponInput} onChange={(e) => setCouponInput(e.target.value)} autoComplete="off" maxLength={20}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); applyCoupon(); } }}
                  className="min-w-0 flex-1 rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm uppercase" />
                <button type="button" disabled={couponBusy || !couponInput.trim()} onClick={applyCoupon} className="btn btn-outline btn-sm">{couponBusy ? 'Checking…' : 'Apply'}</button>
              </div>
            )}
            {couponMsg && <p role="status" className={`mt-2 text-sm font-medium ${applied ? 'text-emerald-700' : 'text-red-700'}`}>{couponMsg}</p>}
          </div>

          {dueBy && left > 0 && (
            <p role="status" className="mt-3 flex items-center gap-2 rounded-2xl bg-amber-50 p-3.5 text-sm font-semibold text-amber-900">
              <Clock size={16} aria-hidden="true" /> Your bike is reserved. Complete payment within {mmss(left)}.
            </p>
          )}
          {error && <p role="alert" className="mt-3 rounded-2xl bg-red-50 p-3.5 text-sm font-medium text-red-700">{error}</p>}
          <button disabled={busy || !quote.data} className="btn btn-primary btn-lg btn-block mt-4">
            {busy ? 'Processing…' : 'Pay & confirm'}
          </button>
          {quote.isPending && <p className="pt-2 text-center text-xs text-ink/50">Calculating your price…</p>}
          {quote.isError && <p className="pt-2 text-center text-xs text-red-700">We could not price this booking. <Link to="/bikes" className="font-semibold underline">Choose dates again</Link></p>}
        </form>

        <aside className="card h-fit p-6 shadow-lift lg:sticky lg:top-24" aria-live="polite">
          <h2 className="mb-4 font-display text-lg font-bold">Price</h2>
          {quote.isPending && <div className="skeleton h-32 rounded-2xl" />}
          {quote.isError && <p role="alert" className="text-sm text-red-700">{quote.error.message}</p>}
          {quote.data && <PriceBreakdown quote={quote.data} />}
          {tip && (
            <p className="mt-4 flex items-start gap-2 rounded-2xl bg-brand/25 p-3.5 text-xs font-semibold">
              <Lightbulb size={14} className="mt-0.5 shrink-0" aria-hidden="true" /> {tip.text}
            </p>
          )}
          <p className="mt-4 text-xs text-ink/50">Final amounts are confirmed by our server at payment. You can cancel for free until you pay.</p>
        </aside>
      </div>
    </div>
  );
}
