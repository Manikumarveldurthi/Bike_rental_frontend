import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createStaff, listStaff, setStaffActive } from '../../api/admin';
import { staffSchema } from '../../validations/staff';
import TextField from '../../components/forms/TextField';
import { Card, ErrorNote } from '../components/Ui';

export default function StaffPage() {
  const qc = useQueryClient();
  const [serverError, setServerError] = useState('');
  const { data } = useQuery({ queryKey: ['admin', 'staff'], queryFn: listStaff });
  const { register, handleSubmit, reset, formState: { errors } } = useForm({ resolver: zodResolver(staffSchema) });
  const refresh = () => qc.invalidateQueries({ queryKey: ['admin', 'staff'] });
  const add = useMutation({ mutationFn: createStaff, onSuccess: () => { reset(); setServerError(''); refresh(); }, onError: (e) => setServerError(e.message) });
  const toggle = useMutation({ mutationFn: ({ id, active }) => setStaffActive(id, active), onSuccess: refresh });
  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-extrabold">Staff</h1>
      <ErrorNote error={toggle.error} />
      <Card>
        <form onSubmit={handleSubmit((v) => add.mutate(v))} noValidate className="grid gap-x-4 sm:grid-cols-2">
          <TextField label="Full name" name="fullName" register={register} error={errors.fullName?.message} />
          <TextField label="Email" name="email" type="email" register={register} error={errors.email?.message} />
          <TextField label="Mobile" name="phone" inputMode="numeric" register={register} error={errors.phone?.message} />
          <TextField label="Temporary password" name="password" type="password" register={register} error={errors.password?.message} />
          {serverError && <p role="alert" className="text-sm text-red-700 sm:col-span-2">{serverError}</p>}
          <button disabled={add.isPending} className="rounded-xl bg-ink px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50 sm:col-span-2 sm:w-fit">Add staff member</button>
        </form>
      </Card>
      <Card className="p-0">
        <ul>
          {data?.map((s) => (
            <li key={s.id} className="flex items-center justify-between border-t border-black/5 px-4 py-3 first:border-0">
              <span><span className="font-semibold">{s.fullName}</span><br /><span className="text-sm text-ink/50">{s.email} · {s.phone}</span></span>
              <button onClick={() => toggle.mutate({ id: s.id, active: !s.enabled })}
                className={`rounded-full px-4 py-1.5 text-sm font-semibold ${s.enabled ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>
                {s.enabled ? 'Active' : 'Inactive'}
              </button>
            </li>
          ))}
          {data?.length === 0 && <li className="p-6 text-center text-ink/50">No staff yet.</li>}
        </ul>
      </Card>
    </div>
  );
}
