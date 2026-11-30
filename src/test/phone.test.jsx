import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { vi, test, expect, beforeEach } from 'vitest';

const updateUser = vi.fn();
let user = { id: 1, phone: '9876543210', phoneVerified: false };
vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ user, updateUser }) }));
const send = vi.fn();
const verify = vi.fn();
vi.mock('../api/account', () => ({ sendPhoneOtp: () => send(), verifyPhoneOtp: (c) => verify(c) }));

import PhoneStatus from '../pages/Account/PhoneStatus';

beforeEach(() => {
  vi.clearAllMocks();
  user = { id: 1, phone: '9876543210', phoneVerified: false };
  send.mockResolvedValue({ resendAfterSeconds: 60, expiresInMinutes: 10 });
});

test('the message says where the code went, including the masked email', async () => {
  send.mockResolvedValue({ resendAfterSeconds: 60, expiresInMinutes: 10, channels: ['WHATSAPP', 'EMAIL'], emailHint: 'a***@gmail.com' });
  render(<PhoneStatus />);
  fireEvent.click(screen.getByRole('button', { name: 'Verify mobile number' }));
  expect(await screen.findByText('We sent a 6-digit code to your WhatsApp and your email (a***@gmail.com).')).toBeTruthy();
});

test('email-only delivery is described as email only', async () => {
  send.mockResolvedValue({ resendAfterSeconds: 60, expiresInMinutes: 10, channels: ['EMAIL'], emailHint: 'a***@gmail.com' });
  render(<PhoneStatus />);
  fireEvent.click(screen.getByRole('button', { name: 'Verify mobile number' }));
  expect(await screen.findByText('We sent a 6-digit code to your email (a***@gmail.com).')).toBeTruthy();
});

test('regression: inside the profile form, verifying never submits the surrounding form and adds no nested form', async () => {
  verify.mockResolvedValue({ id: 1, phoneVerified: true });
  const outerSubmit = vi.fn((e) => e.preventDefault());
  const { container } = render(<form onSubmit={outerSubmit}><PhoneStatus /></form>);
  fireEvent.click(screen.getByRole('button', { name: 'Verify mobile number' }));
  const input = await screen.findByLabelText('6-digit code');
  expect(container.querySelectorAll('form form').length).toBe(0);
  fireEvent.change(input, { target: { value: '123456' } });
  fireEvent.click(screen.getByRole('button', { name: 'Verify' }));
  await waitFor(() => expect(verify).toHaveBeenCalledTimes(1));
  expect(outerSubmit).not.toHaveBeenCalled();
});

test('pressing Enter in the code box verifies once and is not left to submit the page form', async () => {
  verify.mockResolvedValue({ id: 1, phoneVerified: true });
  render(<PhoneStatus />);
  fireEvent.click(screen.getByRole('button', { name: 'Verify mobile number' }));
  const input = await screen.findByLabelText('6-digit code');
  fireEvent.change(input, { target: { value: '123456' } });
  const notPrevented = fireEvent.keyDown(input, { key: 'Enter' });
  expect(notPrevented).toBe(false);                 // default prevented -> no implicit form submission
  await waitFor(() => expect(verify).toHaveBeenCalledWith('123456'));
});

test('a verified number just shows the tick', () => {
  user = { ...user, phoneVerified: true };
  render(<PhoneStatus />);
  expect(screen.getByText(/verified/i)).toBeTruthy();
  expect(screen.queryByRole('button')).toBeNull();
});

test('asking for a code shows the box and locks resend for the cooldown', async () => {
  render(<PhoneStatus />);
  fireEvent.click(screen.getByRole('button', { name: 'Verify mobile number' }));
  expect(await screen.findByLabelText('6-digit code')).toBeTruthy();
  expect(send).toHaveBeenCalledTimes(1);
  const resend = screen.getByRole('button', { name: /Resend code in/ });
  expect(resend.disabled).toBe(true);
});

test('the Verify button needs exactly six digits and letters are ignored', async () => {
  render(<PhoneStatus />);
  fireEvent.click(screen.getByRole('button', { name: 'Verify mobile number' }));
  const input = await screen.findByLabelText('6-digit code');
  fireEvent.change(input, { target: { value: '12ab34' } });
  expect(input.value).toBe('1234');
  expect(screen.getByRole('button', { name: 'Verify' }).disabled).toBe(true);
  fireEvent.change(input, { target: { value: '123456' } });
  expect(screen.getByRole('button', { name: 'Verify' }).disabled).toBe(false);
});

test('the right code updates the signed-in user', async () => {
  verify.mockResolvedValue({ id: 1, phoneVerified: true });
  render(<PhoneStatus />);
  fireEvent.click(screen.getByRole('button', { name: 'Verify mobile number' }));
  fireEvent.change(await screen.findByLabelText('6-digit code'), { target: { value: '123456' } });
  fireEvent.click(screen.getByRole('button', { name: 'Verify' }));
  await waitFor(() => expect(verify).toHaveBeenCalledWith('123456'));
  await waitFor(() => expect(updateUser).toHaveBeenCalledWith({ id: 1, phoneVerified: true }));
});

test('a wrong code shows the server reason and nothing changes', async () => {
  verify.mockRejectedValue(new Error('That code is not correct. 4 attempts left'));
  render(<PhoneStatus />);
  fireEvent.click(screen.getByRole('button', { name: 'Verify mobile number' }));
  fireEvent.change(await screen.findByLabelText('6-digit code'), { target: { value: '000000' } });
  fireEvent.click(screen.getByRole('button', { name: 'Verify' }));
  expect(await screen.findByText(/4 attempts left/)).toBeTruthy();
  expect(updateUser).not.toHaveBeenCalled();
});

test('a send failure (e.g. asked too soon) is shown instead of the code box', async () => {
  send.mockRejectedValue(new Error('Please wait 40 seconds before asking for another code'));
  render(<PhoneStatus />);
  fireEvent.click(screen.getByRole('button', { name: 'Verify mobile number' }));
  expect(await screen.findByText(/Please wait 40 seconds/)).toBeTruthy();
  expect(screen.queryByLabelText('6-digit code')).toBeNull();
});
