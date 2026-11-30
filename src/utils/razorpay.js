let loading;
/** Loads Razorpay Checkout once. Rejects (never hangs) on ad-blockers, offline, or a stalled script. */
export function loadRazorpay(timeoutMs = 12000) {
  if (window.Razorpay) return Promise.resolve();
  loading ??= new Promise((resolve, reject) => {
    const fail = () => {
      loading = undefined;
      document.querySelector('script[data-razorpay]')?.remove();
      reject({ message: 'Could not load the payment window. Check your connection or disable ad-blockers for this site, then try again.' });
    };
    const timer = setTimeout(fail, timeoutMs);
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.dataset.razorpay = '1';
    s.onload = () => { clearTimeout(timer); window.Razorpay ? resolve() : fail(); };
    s.onerror = () => { clearTimeout(timer); fail(); };
    document.body.appendChild(s);
  });
  return loading;
}
