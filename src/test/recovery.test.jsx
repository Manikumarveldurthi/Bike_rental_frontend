import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { vi, test, expect, beforeEach } from 'vitest';
import { resetSchema, forgotSchema } from '../validations/auth';
import ForgotPasswordPage from '../pages/Auth/ForgotPasswordPage';
import ResetPasswordPage from '../pages/Auth/ResetPasswordPage';
import VerifyEmailPage from '../pages/Auth/VerifyEmailPage';

const forgot = vi.fn(() => Promise.resolve('IF_ACCOUNT_EXISTS_EMAIL_SENT'));
const reset = vi.fn();
const verify = vi.fn();
vi.mock('../api/auth', () => ({ forgotPassword: (e) => forgot(e), resetPassword: (t, p) => reset(t, p), verifyEmail: (t) => verify(t) }));
beforeEach(() => { forgot.mockClear(); reset.mockReset(); verify.mockReset(); });

const at = (path, element, route = '/x') => render(
  <StrictMode><QueryClientProvider client={new QueryClient()}><MemoryRouter initialEntries={[path]}><Routes><Route path={route} element={element} /></Routes></MemoryRouter></QueryClientProvider></StrictMode>);

test('schemas', () => {
  expect(forgotSchema.safeParse({ email: 'a@b.io' }).success).toBe(true);
  expect(forgotSchema.safeParse({ email: 'nope' }).success).toBe(false);
  expect(resetSchema.safeParse({ newPassword: 'longenough1', confirm: 'longenough1' }).success).toBe(true);
  expect(resetSchema.safeParse({ newPassword: 'longenough1', confirm: 'different11' }).success).toBe(false);
  expect(resetSchema.safeParse({ newPassword: 'short', confirm: 'short' }).success).toBe(false);
});

test('forgot password: shows the same neutral message and sends the email to the API', async () => {
  at('/x', <ForgotPasswordPage />);
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'asha@example.com' } });
  fireEvent.click(screen.getByRole('button', { name: /send reset link/i }));
  expect(await screen.findByText(/If an account exists for that email/)).toBeTruthy();
  expect(forgot).toHaveBeenCalledWith('asha@example.com');
});

test('reset password: sends the token from the URL with the new password and confirms', async () => {
  reset.mockResolvedValue('PASSWORD_RESET');
  at('/x?token=TOKEN1234567890123456789', <ResetPasswordPage />);
  fireEvent.change(screen.getByLabelText('New password'), { target: { value: 'brandnewpass1' } });
  fireEvent.change(screen.getByLabelText('Confirm new password'), { target: { value: 'brandnewpass1' } });
  fireEvent.click(screen.getByRole('button', { name: /change password/i }));
  expect(await screen.findByText(/password has been changed/i)).toBeTruthy();
  expect(reset).toHaveBeenCalledWith('TOKEN1234567890123456789', 'brandnewpass1');
});

test('reset password: an expired/used link shows the server message and a way to request a new one', async () => {
  reset.mockRejectedValue({ message: 'This link is invalid or has expired. Please request a new one.' });
  at('/x?token=OLDTOKEN123456789012345', <ResetPasswordPage />);
  fireEvent.change(screen.getByLabelText('New password'), { target: { value: 'brandnewpass1' } });
  fireEvent.change(screen.getByLabelText('Confirm new password'), { target: { value: 'brandnewpass1' } });
  fireEvent.click(screen.getByRole('button', { name: /change password/i }));
  expect(await screen.findByText(/invalid or has expired/)).toBeTruthy();
  expect(screen.getByRole('link', { name: /request a new link/i })).toBeTruthy();
});

test('reset password without a token explains the link is incomplete', () => {
  at('/x', <ResetPasswordPage />);
  expect(screen.getByText(/link is incomplete/i)).toBeTruthy();
  expect(screen.queryByLabelText('New password')).toBeNull();
});

test('verify email: spends the one-time link exactly ONCE even under StrictMode, then confirms', async () => {
  verify.mockResolvedValue('EMAIL_VERIFIED');
  at('/x?token=VERIFYTOKEN12345678901', <VerifyEmailPage />);
  expect(await screen.findByText(/email address is confirmed/i)).toBeTruthy();
  expect(verify).toHaveBeenCalledTimes(1);
});

test('verify email: a bad link shows the error', async () => {
  verify.mockRejectedValue({ message: 'This link is invalid or has expired. Please request a new one.' });
  at('/x?token=BADTOKEN1234567890123', <VerifyEmailPage />);
  await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/invalid or has expired/));
});
