import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useSearchParams } from 'react-router-dom';
import { resetPassword } from '../../api/auth';
import { resetSchema } from '../../validations/auth';
import TextField from '../../components/forms/TextField';

export default function ResetPasswordPage() {
  const token = useSearchParams()[0].get('token');
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(resetSchema) });
  const onSubmit = async ({ newPassword }) => {
    setError('');
    try { await resetPassword(token, newPassword); setDone(true); } catch (e) { setError(e.message); }
  };
  return (
    <section className="mx-auto max-w-md px-4 py-12 sm:py-16">
     <div className="card p-7 shadow-lift">
      <h1 className="font-display text-3xl font-extrabold">Choose a new password</h1>
      {!token ? (
        <p role="alert" className="mt-6 rounded-xl bg-red-50 p-4 font-medium text-red-800">This link is incomplete. <Link to="/forgot-password" className="font-semibold underline">Request a new one</Link>.</p>
      ) : done ? (
        <div role="status" className="mt-6 rounded-2xl bg-emerald-50 p-5 font-medium text-emerald-900">
          Your password has been changed and other devices have been signed out. <Link to="/login" className="font-semibold underline">Sign in</Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-2">
          <TextField label="New password" name="newPassword" type="password" register={register} error={errors.newPassword?.message} autoComplete="new-password" />
          <TextField label="Confirm new password" name="confirm" type="password" register={register} error={errors.confirm?.message} autoComplete="new-password" />
          {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700">{error} <Link to="/forgot-password" className="font-semibold underline">Request a new link</Link></p>}
          <button disabled={isSubmitting} className="btn btn-primary btn-lg btn-block">{isSubmitting ? 'Saving…' : 'Change password'}</button>
        </form>
      )}
     </div>
    </section>
  );
}
