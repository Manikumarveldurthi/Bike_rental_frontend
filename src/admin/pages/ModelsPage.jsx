import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminModels, createCategory, createModel, deleteImage, setPrimaryImage, updateModel, uploadImage } from '../../api/admin';
import { listCategories } from '../../api/bikes';
import { modelSchema, toModelRequest } from '../../validations/model';
import { formatINR } from '../../utils/money';
import { Card, ErrorNote } from '../components/Ui';

const field = 'w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm outline-none focus:border-ink focus:ring-2 focus:ring-brand';
const Label = ({ text, error, children }) => (
  <label className="block"><span className="mb-1 block text-xs font-semibold">{text}</span>{children}<span role="alert" className="block min-h-4 text-xs text-red-600">{error}</span></label>
);

function ImageManager({ model }) {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: ['admin', 'models'] });
  const upload = useMutation({
    mutationFn: async (files) => { for (const f of files) await uploadImage(model.id, f); },   // sequential: keeps the "first = main" rule simple
    onSuccess: refresh,
  });
  const remove = useMutation({ mutationFn: deleteImage, onSuccess: refresh });
  const main = useMutation({ mutationFn: setPrimaryImage, onSuccess: refresh });
  return (
    <div className="mt-4 border-t border-black/5 pt-4">
      <h3 className="text-sm font-bold">Photos <span className="font-normal text-ink/50">({model.images.length}/8, JPEG/PNG/WebP up to 5 MB)</span></h3>
      <ErrorNote error={upload.error ?? remove.error ?? main.error} />
      <div className="mt-3 flex flex-wrap gap-3">
        {model.images.map((im) => (
          <figure key={im.id} className="w-28">
            <img src={im.url} alt="" className="h-20 w-28 rounded-xl object-cover" />
            <figcaption className="mt-1 flex items-center justify-between text-xs">
              {im.primary ? <span className="font-semibold text-emerald-700">Main</span> : <button onClick={() => main.mutate(im.id)} className="underline">Make main</button>}
              <button onClick={() => window.confirm('Delete this photo?') && remove.mutate(im.id)} className="text-red-700 underline" aria-label="Delete photo">Delete</button>
            </figcaption>
          </figure>
        ))}
        {model.images.length < 8 && (
          <label className="grid h-20 w-28 cursor-pointer place-items-center rounded-xl border-2 border-dashed border-black/20 text-center text-xs font-semibold text-ink/60 hover:border-ink">
            {upload.isPending ? 'Uploading…' : '+ Add photos'}
            <input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden disabled={upload.isPending}
              onChange={(e) => { const files = [...e.target.files]; e.target.value = ''; if (files.length) upload.mutate(files); }} />
          </label>
        )}
      </div>
    </div>
  );
}

function ModelForm({ model, categories, onSaved, onCancel }) {
  const qc = useQueryClient();
  const [error, setError] = useState('');
  const [newCat, setNewCat] = useState('');
  const defaults = model ?? { name: '', brand: '', categoryId: '', engineCc: '', transmission: 'MANUAL', fuelType: 'PETROL', mileageKmpl: '', description: '', pricePerDay: '', securityDeposit: 0, active: true };
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(modelSchema),
    defaultValues: { ...defaults, mileageKmpl: defaults.mileageKmpl ?? '', description: defaults.description ?? '' },
  });
  const addCat = useMutation({ mutationFn: createCategory, onSuccess: () => { setNewCat(''); qc.invalidateQueries({ queryKey: ['categories'] }); }, onError: (e) => setError(e.message) });
  const onSubmit = async (v) => {
    setError('');
    try {
      const body = toModelRequest(v);
      if (model) { await updateModel(model.id, body); onSaved(model.id); } else { onSaved(await createModel(body)); }
    } catch (e) { setError(e.message); }
  };
  return (
    <Card>
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <h2 className="mb-3 font-display text-lg font-bold">{model ? `Edit ${model.name}` : 'New bike model'}</h2>
        <div className="grid gap-x-4 sm:grid-cols-2 lg:grid-cols-3">
          <Label text="Name" error={errors.name?.message}><input className={field} {...register('name')} /></Label>
          <Label text="Brand" error={errors.brand?.message}><input className={field} {...register('brand')} /></Label>
          <Label text="Category" error={errors.categoryId?.message}>
            <select className={field} {...register('categoryId')}><option value="">Choose…</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          </Label>
          <Label text="Engine (cc)" error={errors.engineCc?.message}><input inputMode="numeric" className={field} {...register('engineCc')} /></Label>
          <Label text="Transmission" error={errors.transmission?.message}><select className={field} {...register('transmission')}><option value="MANUAL">Manual</option><option value="AUTOMATIC">Automatic</option></select></Label>
          <Label text="Fuel" error={errors.fuelType?.message}><input className={field} {...register('fuelType')} /></Label>
          <Label text="Mileage (km/l, optional)" error={errors.mileageKmpl?.message}><input inputMode="decimal" className={field} {...register('mileageKmpl')} /></Label>
          <Label text="Price per day (INR)" error={errors.pricePerDay?.message}><input inputMode="decimal" className={field} {...register('pricePerDay')} /></Label>
          <Label text="Refundable deposit (INR)" error={errors.securityDeposit?.message}><input inputMode="decimal" className={field} {...register('securityDeposit')} /></Label>
        </div>
        <Label text="Description" error={errors.description?.message}><textarea rows={3} className={field} {...register('description')} /></Label>
        <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" {...register('active')} /> Visible to customers</label>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          <input aria-label="New category name" placeholder="Need another category?" value={newCat} onChange={(e) => setNewCat(e.target.value)} className="rounded-xl border border-black/10 px-3 py-2" />
          <button type="button" disabled={!newCat.trim() || addCat.isPending} onClick={() => addCat.mutate(newCat)} className="rounded-xl border border-ink px-3 py-2 font-semibold disabled:opacity-40">Add category</button>
        </div>
        {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <div className="mt-4 flex gap-3">
          <button disabled={isSubmitting} className="rounded-xl bg-ink px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{model ? 'Save changes' : 'Create model'}</button>
          <button type="button" onClick={onCancel} className="rounded-xl px-5 py-2.5 text-sm font-semibold underline">Close</button>
        </div>
      </form>
      {model ? <ImageManager model={model} /> : <p className="mt-4 text-xs text-ink/50">Save the model first, then you can add photos.</p>}
    </Card>
  );
}

export default function ModelsPage() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState(null);        // null | 'new' | model id
  const models = useQuery({ queryKey: ['admin', 'models'], queryFn: adminModels });
  const cats = useQuery({ queryKey: ['categories'], queryFn: listCategories });
  const current = typeof editing === 'number' ? models.data?.find((m) => m.id === editing) : null;
  const refresh = () => { qc.invalidateQueries({ queryKey: ['admin', 'models'] }); qc.invalidateQueries({ queryKey: ['catalogue'] }); };
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-extrabold">Bike models</h1>
        <button onClick={() => setEditing('new')} className="rounded-xl bg-brand px-4 py-2 text-sm font-semibold">+ New model</button>
      </div>
      <p className="text-sm text-ink/60">A model is what customers see (photos, price). Add the physical bikes of each model under <strong>Bikes</strong>; customers can only book a model that has at least one active bike.</p>
      <ErrorNote error={models.error ?? cats.error} />
      {editing && (
        <ModelForm key={editing} model={current} categories={cats.data ?? []} onCancel={() => setEditing(null)}
          onSaved={(id) => { refresh(); setEditing(id); }} />
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {models.data?.map((m) => (
          <Card key={m.id} className="p-0 overflow-hidden">
            <div className="aspect-[16/9] bg-ink/5">{m.images[0] && <img src={m.images[0].url} alt={m.name} className="h-full w-full object-cover" />}</div>
            <div className="p-4">
              <div className="flex items-start justify-between gap-2"><p className="font-display font-bold">{m.name}</p>
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${m.active ? 'bg-emerald-100 text-emerald-800' : 'bg-ink/10'}`}>{m.active ? 'Visible' : 'Hidden'}</span></div>
              <p className="text-sm text-ink/60">{m.brand} · {m.category} · {m.engineCc} cc</p>
              <p className="mt-1 text-sm"><strong>{formatINR(m.pricePerDay)}</strong>/day · {m.units} bike{m.units === 1 ? '' : 's'} · {m.images.length} photo{m.images.length === 1 ? '' : 's'}</p>
              {m.units === 0 && <p className="mt-1 text-xs font-semibold text-amber-800">No physical bikes yet, so it cannot be booked.</p>}
              <button onClick={() => setEditing(m.id)} className="mt-3 rounded-full border border-ink px-4 py-1.5 text-sm font-semibold">Edit</button>
            </div>
          </Card>
        ))}
      </div>
      {models.data?.length === 0 && <p className="text-ink/60">No models yet. Click “New model”.</p>}
    </div>
  );
}
