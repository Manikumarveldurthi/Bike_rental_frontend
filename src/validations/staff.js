import { z } from 'zod';

export const staffSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter a name').max(120),
  email: z.string().trim().email('Enter a valid email'),
  phone: z.string().regex(/^[6-9][0-9]{9}$/, 'Enter a valid 10-digit mobile number'),
  password: z.string().min(10, 'At least 10 characters').max(72),
});
