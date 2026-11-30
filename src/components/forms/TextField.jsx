export default function TextField({ label, error, register, name, ...props }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold">{label}</span>
      <input {...register(name)} {...props}
        className="field" />
      <span role="alert" className="mt-1 block min-h-4 text-xs font-medium text-red-600">{error}</span>
    </label>
  );
}
