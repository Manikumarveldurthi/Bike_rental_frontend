import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { verifyEmail } from '../../api/auth';

export default function VerifyEmailPage() {
  const token = useSearchParams()[0].get('token');
  // A query (not an effect) so React StrictMode's double-mount shares ONE request; a one-time link must not be spent twice.
  const { isPending, isError, error } = useQuery({
    queryKey: ['verify-email', token], queryFn: () => verifyEmail(token), enabled: Boolean(token), retry: false, staleTime: Infinity, gcTime: Infinity,
  });
  return (
    <section className="mx-auto max-w-md px-4 py-12 text-center sm:py-16">
     <div className="card p-7 shadow-lift">
      <h1 className="font-display text-3xl font-extrabold">Email confirmation</h1>
      {!token && <p role="alert" className="mt-6 text-red-700">This link is incomplete.</p>}
      {token && isPending && <p className="mt-6 text-ink/60">Confirming…</p>}
      {token && isError && <p role="alert" className="mt-6 rounded-xl bg-red-50 p-4 font-medium text-red-800">{error.message}</p>}
      {token && !isPending && !isError && <p role="status" className="mt-6 rounded-2xl bg-emerald-50 p-5 font-medium text-emerald-900">Thank you! Your email address is confirmed.</p>}
      <p className="mt-6"><Link to="/account" className="btn btn-dark">Go to my account</Link></p>
     </div>
    </section>
  );
}
