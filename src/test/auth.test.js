import { test, expect } from 'vitest';
import { registerSchema } from '../validations/auth';

const ok = { fullName: 'Asha K', email: 'a@b.com', phone: '9876543210', password: 'longenough' };

test('valid registration passes', () => expect(registerSchema.safeParse(ok).success).toBe(true));
test('rejects non-Indian mobile numbers', () => expect(registerSchema.safeParse({ ...ok, phone: '1234567890' }).success).toBe(false));
test('rejects short passwords', () => expect(registerSchema.safeParse({ ...ok, password: 'short' }).success).toBe(false));
