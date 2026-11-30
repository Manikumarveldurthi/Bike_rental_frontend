import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAuth } from '../../context/AuthContext';
import { changePassword, sendVerification, updateProfile } from '../../api/account';
import { passwordSchema, profileSchema } from '../../validations/account';
import TextField from '../../components/forms/TextField';
import PhoneStatus from './PhoneStatus';

function EmailStatus() {
  const { user } = useAuth();
  const [msg, setMsg] = useState('');
  if (user.emailVerified) return <p className="mt-1 text-sm font-semibold text-emerald-700">Email confirmed ✓</p>;
  const send = async () => { setMsg(''); try { await sendVerification(); setMsg('Check your inbox for the confirmation link.'); } catch (e) { setMsg(e.message); } };
  return (
    <p className="mt-1 text-sm text-amber-800">Email not confirmed.{' '}
      <button type="button" onClick={send} className="font-semibold underline">Send confirmation email</button>
      {msg && <span role="status" className="ml-2 text-ink/70">{msg}</span>}
    </p>
  );
}

function NameForm() {
  const { user, updateUser } = useAuth();
  const [msg, setMsg] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(profileSchema), defaultValues: { fullName: user.fullName } });
  const onSubmit = async ({ fullName }) => {
    setMsg('');
    try { updateUser(await updateProfile(fullName)); setMsg('Saved.'); } catch (e) { setMsg(e.message); }
  };
  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="card p-6">
      <h2 className="font-display text-lg font-bold">Your details</h2>
      <p className="mt-1 text-sm text-ink/60">{user.email} · {user.phone}</p>
      <EmailStatus />
      <PhoneStatus />
      <div className="mt-3"><TextField label="Full name" name="fullName" register={register} error={errors.fullName?.message} /></div>
      <button disabled={isSubmitting} className="btn btn-dark btn-sm">Save</button>
      {msg && <span role="status" className="ml-3 text-sm">{msg}</span>}
    </form>
  );
}

function PasswordForm() {
  const [msg, setMsg] = useState({ text: '', ok: false });
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(passwordSchema) });
  const onSubmit = async ({ currentPassword, newPassword }) => {
    setMsg({ text: '', ok: false });
    try { await changePassword({ currentPassword, newPassword }); reset(); setMsg({ text: 'Password changed.', ok: true }); }
    catch (e) { setMsg({ text: e.message, ok: false }); }
  };
  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="card p-6">
      <h2 className="font-display text-lg font-bold">Change password</h2>
      <TextField label="Current password" name="currentPassword" type="password" register={register} error={errors.currentPassword?.message} autoComplete="current-password" />
      <TextField label="New password" name="newPassword" type="password" register={register} error={errors.newPassword?.message} autoComplete="new-password" />
      <TextField label="Confirm new password" name="confirm" type="password" register={register} error={errors.confirm?.message} autoComplete="new-password" />
      <button disabled={isSubmitting} className="btn btn-dark btn-sm">Update password</button>
      {msg.text && <p role={msg.ok ? 'status' : 'alert'} className={`mt-3 text-sm ${msg.ok ? 'text-emerald-700' : 'text-red-700'}`}>{msg.text}</p>}
    </form>
  );
}

export default function ProfilePage() {
  return <div className="space-y-4"><h1 className="font-display text-3xl font-extrabold">Profile</h1><NameForm /><PasswordForm /></div>;
}
