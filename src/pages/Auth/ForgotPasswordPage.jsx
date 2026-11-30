import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'react-router-dom';
import { forgotPassword } from '../../api/auth';
import { forgotSchema } from '../../validations/auth';
import TextField from '../../components/forms/TextField';

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(forgotSchema) });
  const onSubmit = async ({ email }) => {
    setError('');
    try { await forgotPassword(email); setSent(true); } catch (e) { setError(e.message); }
  };
  return (
    <section className="mx-auto max-w-md px-4 py-12 sm:py-16">
     <div className="card p-7 shadow-lift">
      <h1 className="font-display text-3xl font-extrabold">Forgot your password?</h1>
      {sent ? (
        // Same message whether or not the email has an account (no account enumeration).
        <div role="status" className="mt-6 rounded-2xl bg-emerald-50 p-5 font-medium text-emerald-900">
          If an account exists for that email, we have sent a link to reset your password. It works for 30 minutes. Check your spam folder too.
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-2">
          <p className="text-sm text-ink/60">Enter your email and we will send you a reset link.</p>
          <TextField label="Email" name="email" type="email" register={register} error={errors.email?.message} autoComplete="email" />
          {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700">{error}</p>}
          <button disabled={isSubmitting} className="btn btn-primary btn-lg btn-block">{isSubmitting ? 'Sending…' : 'Send reset link'}</button>
        </form>
      )}
      <p className="mt-6 text-center text-sm"><Link to="/login" className="font-semibold underline decoration-brand decoration-2 underline-offset-4">Back to sign in</Link></p>
     </div>
    </section>
  );
}
