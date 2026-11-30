import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { sendPhoneOtp, verifyPhoneOtp } from '../../api/account';

/**
 * NOTE: this component is rendered INSIDE the profile's name <form>, so it must not contain a <form> of its own and every button must be
 * type="button", and Enter must be handled here: a nested <form> (or a submit button) also submits the name form around it.
 * Mobile verification: "Verify" -> 6-digit code arrives on WhatsApp -> enter it. Resend is locked for 60 s (the server enforces it too). */
export default function PhoneStatus() {
  const { user, updateUser } = useAuth();
  const [stage, setStage] = useState('idle');          // idle | sent
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait <= 0) return undefined;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  if (user.phoneVerified) return <p className="mt-1 text-sm font-semibold text-emerald-700">Mobile number verified ✓</p>;

  const send = async () => {
    setMsg(''); setBusy(true);
    try {
      const r = await sendPhoneOtp();
      setStage('sent'); setCode(''); setWait(r?.resendAfterSeconds ?? 60);
      const where = (r?.channels ?? []).map((c) => (c === 'WHATSAPP' ? 'your WhatsApp' : `your email${r.emailHint ? ` (${r.emailHint})` : ''}`));
      setMsg(where.length ? `We sent a 6-digit code to ${where.join(' and ')}.` : 'We sent you a 6-digit code.');
    } catch (e) { setMsg(e.message ?? 'Could not send the code. Please try again.'); } finally { setBusy(false); }
  };
  const verify = async () => {
    if (code.length !== 6 || busy) return;
    setMsg(''); setBusy(true);
    try { updateUser(await verifyPhoneOtp(code)); } catch (err) { setMsg(err.message ?? 'Could not verify the code.'); } finally { setBusy(false); }
  };

  return (
    <div className="mt-1 text-sm">
      {stage === 'idle' && (
        <p className="text-amber-800">Mobile number not verified.{' '}
          <button type="button" disabled={busy} onClick={send} className="font-semibold underline">Verify mobile number</button></p>
      )}
      {stage === 'sent' && (
        <div className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="otp">6-digit code</label>
          <input id="otp" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" autoComplete="one-time-code"
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); verify(); } }}
            placeholder="6-digit code" className="w-32 rounded-xl border border-black/10 bg-white px-3 py-2 tracking-widest" />
          <button type="button" disabled={busy || code.length !== 6} onClick={verify} className="btn btn-dark btn-sm">Verify</button>
          <button type="button" disabled={busy || wait > 0} onClick={send} className="font-semibold underline disabled:no-underline disabled:opacity-50">
            {wait > 0 ? `Resend code in ${wait}s` : 'Resend code'}
          </button>
        </div>
      )}
      {msg && <p role="status" className="mt-1 text-ink/70">{msg}</p>}
    </div>
  );
}
