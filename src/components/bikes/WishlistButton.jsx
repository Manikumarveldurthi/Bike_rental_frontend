import { Heart } from 'lucide-react';
import { useWishlist } from '../../hooks/useWishlist';

export default function WishlistButton({ modelId, className = '' }) {
  const { isSaved, toggle } = useWishlist();
  const saved = isSaved(modelId);
  return (
    <button type="button" aria-pressed={saved} aria-label={saved ? 'Remove from saved bikes' : 'Save this bike'} onClick={() => toggle(modelId)}
      className={`grid h-10 w-10 place-items-center rounded-full bg-white/95 shadow-sm backdrop-blur transition duration-200 hover:scale-110 active:scale-90 ${className}`}>
      <Heart size={18} aria-hidden="true" className={saved ? 'fill-red-500 text-red-500' : 'text-ink/60'} />
    </button>
  );
}
