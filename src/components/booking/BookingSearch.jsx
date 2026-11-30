import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, CalendarDays, Clock, MapPin, Search } from 'lucide-react';
import { searchSchema, toSearchParams } from '../../validations/search';

const field = 'field';

function Field({ label, icon: Icon, error, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-ink/70">
        <Icon size={14} className="text-ink" aria-hidden="true" /> {label}
      </span>
      {children}
      <span role="alert" className="mt-1 block min-h-4 text-xs font-medium text-red-600">{error}</span>
    </label>
  );
}

export default function BookingSearch({ initial }) {
  const navigate = useNavigate();
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(searchSchema),
    defaultValues: initial ?? { pickupTime: '09:00', returnTime: '09:00', location: '' },
  });

  const onSubmit = (v) => navigate(`/bikes?${new URLSearchParams(toSearchParams(v))}`);

  return (
    <motion.form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.5, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      className="on-light w-full rounded-[1.75rem] bg-white p-4 text-ink shadow-2xl shadow-black/40 ring-1 ring-black/5 transition-shadow duration-500 focus-within:shadow-[0_30px_80px_-20px_rgba(255,209,0,0.35)] sm:p-6"
      aria-label="Search available bikes"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="font-display text-lg font-bold">Find your ride</p>
        <p className="hidden items-center gap-1.5 text-xs font-medium text-ink/60 sm:flex">
          <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" /> Live availability
        </p>
      </div>
      <div className="grid gap-x-3 sm:grid-cols-2 lg:grid-cols-5">
        <Field label="Pickup date" icon={CalendarDays} error={errors.pickupDate?.message}>
          <input type="date" className={field} {...register('pickupDate')} />
        </Field>
        <Field label="Pickup time" icon={Clock} error={errors.pickupTime?.message}>
          <input type="time" className={field} {...register('pickupTime')} />
        </Field>
        <Field label="Return date" icon={CalendarDays} error={errors.returnDate?.message}>
          <input type="date" className={field} {...register('returnDate')} />
        </Field>
        <Field label="Return time" icon={Clock} error={errors.returnTime?.message}>
          <input type="time" className={field} {...register('returnTime')} />
        </Field>
        <Field label="Delivery location" icon={MapPin} error={errors.location?.message}>
          <input type="text" placeholder="Hotel / area" className={field} {...register('location')} />
        </Field>
      </div>
      <button className="btn btn-primary btn-lg btn-block mt-1">
        <Search size={18} aria-hidden="true" /> Find available bikes <ArrowRight size={18} className="btn-arrow" aria-hidden="true" />
      </button>
    </motion.form>
  );
}
