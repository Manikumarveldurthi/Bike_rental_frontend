import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { test, expect } from 'vitest';
import { bookingSchema } from '../validations/booking';
import RequireAuth from '../components/auth/RequireAuth';

const base = { fullName: 'Asha K', phone: '9876543210', email: 'a@b.com', deliveryRequested: false };

test('pickup-only booking needs no address', () => expect(bookingSchema.safeParse(base).success).toBe(true));
test('delivery requires an address', () => expect(bookingSchema.safeParse({ ...base, deliveryRequested: true, address: 'x' }).success).toBe(false));
test('delivery with address is valid', () =>
  expect(bookingSchema.safeParse({ ...base, deliveryRequested: true, address: '12 Rue Dumas, White Town' }).success).toBe(true));
test('schema has no client-supplied price fields', () => expect(Object.keys(bookingSchema.shape)).not.toContain('amount'));

test('RequireAuth sends anonymous visitors to /login', async () => {
  render(
    <MemoryRouter initialEntries={['/book/1?pickup=x']}>
      <Routes>
        <Route path="/book/:id" element={<RequireAuth><p>secret</p></RequireAuth>} />
        <Route path="/login" element={<p>login page</p>} />
      </Routes>
    </MemoryRouter>,
  );
  expect(await screen.findByText('login page')).toBeTruthy();
  expect(screen.queryByText('secret')).toBeNull();
});
