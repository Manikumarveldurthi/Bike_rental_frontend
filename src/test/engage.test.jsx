import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { vi, test, expect } from 'vitest';

const save = vi.fn(() => Promise.resolve(null));
const unsave = vi.fn(() => Promise.resolve(null));
const submit = vi.fn(() => Promise.resolve({}));
let signedIn = true;
vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ user: signedIn ? { id: 1, roles: ['CUSTOMER'] } : null }) }));
vi.mock('../api/engage', () => ({
  wishlistIds: () => Promise.resolve([7]),
  saveBike: (id) => save(id),
  unsaveBike: (id) => unsave(id),
  myReviews: () => Promise.resolve([]),
  submitReview: (b) => submit(b),
  bikeReviews: () => Promise.resolve({
    summary: { average: 4.5, count: 2, distribution: [0, 0, 0, 1, 1] },
    reviews: { items: [{ id: 1, rating: 5, comment: 'Smooth ride', name: 'Asha K.', createdAt: '2030-01-01T00:00:00Z' }], total: 2, page: 0, size: 6 },
  }),
}));

import WishlistButton from '../components/bikes/WishlistButton';
import ReviewsSection from '../components/bikes/ReviewsSection';
import ReviewBox from '../pages/Account/ReviewBox';

const wrap = (ui) => render(<QueryClientProvider client={new QueryClient()}><MemoryRouter>{ui}</MemoryRouter></QueryClientProvider>);

test('heart shows saved state and toggles with the right call', async () => {
  wrap(<><WishlistButton modelId={7} /><WishlistButton modelId={8} /></>);
  const [saved, notSaved] = await screen.findAllByRole('button');
  await waitFor(() => expect(saved.getAttribute('aria-pressed')).toBe('true'));
  expect(notSaved.getAttribute('aria-pressed')).toBe('false');
  fireEvent.click(saved);
  await waitFor(() => expect(unsave).toHaveBeenCalledWith(7));
  fireEvent.click(notSaved);
  await waitFor(() => expect(save).toHaveBeenCalledWith(8));
});

test('a signed-out visitor tapping the heart is not saved anything', async () => {
  signedIn = false;
  save.mockClear();
  wrap(<WishlistButton modelId={9} />);
  fireEvent.click(await screen.findByRole('button'));
  expect(save).not.toHaveBeenCalled();
  signedIn = true;
});

test('reviews section shows the average, count and reviewer name', async () => {
  wrap(<ReviewsSection modelId={7} />);
  expect(await screen.findByText('4.5')).toBeTruthy();
  expect(screen.getByText(/2 reviews/)).toBeTruthy();
  expect(screen.getByText('Smooth ride')).toBeTruthy();
  expect(screen.getByText(/Asha K\./)).toBeTruthy();
});

test('review form needs a star rating before it can be sent, then sends rating + comment', async () => {
  wrap(<ReviewBox reference="PRDONE1" />);
  fireEvent.click(await screen.findByRole('button', { name: 'Rate this ride' }));
  const send = screen.getByRole('button', { name: 'Submit review' });
  expect(send.disabled).toBe(true);
  fireEvent.click(screen.getByRole('radio', { name: '4 stars' }));
  fireEvent.change(screen.getByLabelText(/comment/i), { target: { value: 'Good bike' } });
  fireEvent.click(send);
  await waitFor(() => expect(submit).toHaveBeenCalledWith({ reference: 'PRDONE1', rating: 4, comment: 'Good bike' }));
});
