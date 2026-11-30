import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { savedBikes } from '../../api/engage';
import BikeCard from '../../components/bikes/BikeCard';

export default function SavedBikesPage() {
  const { data, isPending, error } = useQuery({ queryKey: ['saved-bikes'], queryFn: savedBikes });
  if (isPending) return <div className="skeleton h-40 rounded-3xl" />;
  if (error) return <p role="alert" className="text-red-700">{error.message}</p>;
  return (
    <div className="space-y-4">
      <h1 className="font-display text-3xl font-extrabold">Saved bikes</h1>
      {data.length === 0
        ? <p className="text-ink/60">No saved bikes yet. Tap the heart on any bike to keep it here. <Link to="/bikes" className="font-semibold underline">Browse bikes</Link></p>
        : <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{data.map((b) => <BikeCard key={b.id} bike={b} />)}</div>}
    </div>
  );
}
