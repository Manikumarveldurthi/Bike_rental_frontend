import { z } from 'zod';

// Mirrors backend Bean Validation; the backend remains the source of truth.
export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email'),
  password: z.string().min(1, 'Enter your password'),
});

export const registerSchema = loginSchema.extend({
  fullName: z.string().trim().min(2, 'Enter your full name').max(120),
  phone: z.string().regex(/^[6-9][0-9]{9}$/, 'Enter a valid 10-digit mobile number'),
  password: z.string().min(8, 'At least 8 characters').max(72),
});

export const forgotSchema = z.object({ email: z.string().trim().email('Enter a valid email') });

export const resetSchema = z
  .object({ newPassword: z.string().min(8, 'At least 8 characters').max(72), confirm: z.string() })
  .superRefine((v, ctx) => { if (v.newPassword !== v.confirm) ctx.addIssue({ code: 'custom', path: ['confirm'], message: 'Passwords do not match' }); });
