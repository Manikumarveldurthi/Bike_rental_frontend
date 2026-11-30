import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { saveBike, unsaveBike, wishlistIds } from '../api/engage';

/** Saved-bike state for the signed-in customer. Signed-out visitors are sent to log in when they tap a heart. */
export function useWishlist() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const loc = useLocation();
  const { data } = useQuery({ queryKey: ['wishlist-ids'], queryFn: wishlistIds, enabled: !!user, staleTime: 60000 });
  const ids = new Set(data ?? []);
  const refresh = () => { qc.invalidateQueries({ queryKey: ['wishlist-ids'] }); qc.invalidateQueries({ queryKey: ['saved-bikes'] }); };
  const mutation = useMutation({
    mutationFn: ({ id, saved }) => (saved ? unsaveBike(id) : saveBike(id)),
    // Optimistic: the heart flips at once; if the server says no, the refetch below puts it back.
    onMutate: async ({ id, saved }) => {
      await qc.cancelQueries({ queryKey: ['wishlist-ids'] });
      qc.setQueryData(['wishlist-ids'], (old = []) => (saved ? old.filter((x) => x !== id) : [...old, id]));
    },
    onSettled: refresh,
  });
  const toggle = (id) => {
    if (!user) { navigate('/login', { state: { from: loc.pathname + loc.search } }); return; }
    mutation.mutate({ id, saved: ids.has(id) });
  };
  return { isSaved: (id) => ids.has(id), toggle, error: mutation.error };
}
