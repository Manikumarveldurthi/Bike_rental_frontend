import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { loginUser, registerUser } from '../../api/auth';
import { useAuth } from '../../context/AuthContext';
import { loginSchema, registerSchema } from '../../validations/auth';
import { Bike } from 'lucide-react';
import TextField from '../../components/forms/TextField';

const homeFor = (user) => (user.roles.includes('ADMIN') ? '/admin' : user.roles.includes('STAFF') ? '/staff' : '/');

/** One page component serves /login and /register; the mode only changes schema, fields and endpoint. */
export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const { signIn, user } = useAuth();
  const navigate = useNavigate();
  const from = useLocation().state?.from;
  const [serverError, setServerError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(isRegister ? registerSchema : loginSchema),
  });

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const auth = await (isRegister ? registerUser : loginUser)(values);
      signIn(auth);
      navigate(from ?? homeFor(auth.user), { replace: true });
    } catch (e) {
      setServerError(e.message);
    }
  };

  // Already signed in (e.g. the login was restored after a reload): go to the right dashboard, don't show the form.
  if (user && !isSubmitting) return <Navigate to={from ?? homeFor(user)} replace />;

  return (
    <section className="mx-auto max-w-md px-4 py-12 sm:py-16">
      <div className="card overflow-hidden shadow-lift">
        <div className="on-dark relative overflow-hidden bg-ink px-7 pb-7 pt-8 text-white">
          <div aria-hidden="true" className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-brand/25 blur-2xl" />
          <span className="relative grid h-11 w-11 place-items-center rounded-2xl bg-brand text-ink"><Bike size={22} aria-hidden="true" /></span>
          <h1 className="relative mt-5 font-display text-3xl font-extrabold">{isRegister ? 'Create your account' : 'Welcome back'}</h1>
        </div>
      <div className="p-7">
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-2">
        {isRegister && <TextField label="Full name" name="fullName" register={register} error={errors.fullName?.message} autoComplete="name" />}
        <TextField label="Email" name="email" type="email" register={register} error={errors.email?.message} autoComplete="email" />
        {isRegister && <TextField label="Mobile number" name="phone" inputMode="numeric" register={register} error={errors.phone?.message} autoComplete="tel-national" />}
        <TextField label="Password" name="password" type="password" register={register} error={errors.password?.message} autoComplete={isRegister ? 'new-password' : 'current-password'} />
        {serverError && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700">{serverError}</p>}
        {!isRegister && <p className="text-right text-sm"><Link to="/forgot-password" className="font-semibold underline">Forgot password?</Link></p>}
        <button disabled={isSubmitting} className="btn btn-primary btn-lg btn-block">
          {isSubmitting ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in'}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-ink/60">
        {isRegister ? 'Already registered?' : 'New here?'}{' '}
        <Link to={isRegister ? '/login' : '/register'} className="font-semibold text-ink underline decoration-brand decoration-2 underline-offset-4 hover:bg-brand/30">{isRegister ? 'Sign in' : 'Create an account'}</Link>
      </p>
      </div>
      </div>
    </section>
  );
}
