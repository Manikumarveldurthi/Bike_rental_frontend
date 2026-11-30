import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { listSettings, saveSetting } from '../../api/admin';
import { Card, ErrorNote } from '../components/Ui';

const LABELS = {
  'pricing.delivery_charge': 'Delivery charge (INR)', 'pricing.tax_percent': 'GST / tax (%)', 'payment.advance_percent': 'Advance payment (%)',
  'booking.hold_ttl_minutes': 'Reservation hold (minutes)', 'booking.buffer_minutes': 'Turnaround buffer (minutes)',
  'booking.payment_window_minutes': 'Payment window (minutes)', 'notify.delivery_reminder_hours': 'Delivery reminders (hours before, comma separated)',
  'notify.return_reminder_hours': 'Return reminders (hours before)', 'notify.overdue_after_minutes': 'Overdue alert after (minutes)',
  'delivery.center_lat': 'Delivery centre latitude (shop location, e.g. 11.9416)', 'delivery.center_lng': 'Delivery centre longitude (e.g. 79.8083)',
  'delivery.max_radius_km': 'Max delivery distance in km (blank = no limit; needs both centre values)',
  'business.legal_name': 'Business name (shown on invoices)', 'business.address': 'Business address (invoices)', 'business.gstin': 'GSTIN (15 characters, optional)',
  'business.contact_phone': 'Contact phone (invoices)', 'business.contact_email': 'Contact email (invoices)',
  'booking.documents_to_carry': 'Documents customers must carry (separate with ; )',
  'owner.whatsapp_number': 'Owner WhatsApp (country code + number, e.g. 919876543210)', 'owner.email': 'Owner email',
};

function Row({ setting }) {
  const qc = useQueryClient();
  const [value, setValue] = useState(setting.value);
  const save = useMutation({ mutationFn: () => saveSetting(setting.key, value), onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'settings'] }) });
  return (
    <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="flex flex-wrap items-end gap-3 border-t border-black/5 py-3 first:border-0">
      <label className="min-w-0 flex-1">
        <span className="block text-sm font-semibold">{LABELS[setting.key] ?? setting.key}</span>
        <input value={value} onChange={(e) => setValue(e.target.value)} className="mt-1 w-full rounded-xl border border-black/10 px-3 py-2 text-sm" />
      </label>
      <button disabled={save.isPending || value === setting.value} className="rounded-xl bg-ink px-4 py-2 text-sm font-semibold text-white disabled:opacity-30">{save.isSuccess && value === setting.value ? 'Saved' : 'Save'}</button>
      {save.error && <p role="alert" className="w-full text-xs text-red-700">{save.error.message}</p>}
    </form>
  );
}

export default function SettingsPage() {
  const { data, isPending, error } = useQuery({ queryKey: ['admin', 'settings'], queryFn: listSettings });
  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-extrabold">Settings</h1>
      <ErrorNote error={error} />
      {isPending && <div className="h-32 animate-pulse rounded-2xl bg-ink/10" />}
      <Card>{data?.map((s) => <Row key={s.key + s.value} setting={s} />)}</Card>
      <p className="text-xs text-ink/50">Empty fields are not set yet: related alerts, limits and invoice details stay off or blank until you fill them in.</p>
    </div>
  );
}
