export default function BikeCardSkeleton() {
  return (
    <div className="card overflow-hidden" aria-hidden="true">
      <div className="skeleton aspect-[4/3]" />
      <div className="space-y-3 p-5">
        <div className="skeleton h-3 w-1/3 rounded-full" />
        <div className="skeleton h-6 w-2/3 rounded-full" />
        <div className="flex gap-2"><div className="skeleton h-6 w-16 rounded-full" /><div className="skeleton h-6 w-20 rounded-full" /></div>
        <div className="flex items-center justify-between border-t border-line pt-4"><div className="skeleton h-8 w-24 rounded-full" /><div className="skeleton h-9 w-28 rounded-full" /></div>
      </div>
    </div>
  );
}
