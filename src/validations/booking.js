import { z } from 'zod';

// No amounts anywhere: the server prices everything.
export const bookingSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Enter your full name').max(120),
    phone: z.string().regex(/^[6-9][0-9]{9}$/, 'Enter a valid 10-digit mobile number'),
    email: z.string().trim().email('Enter a valid email'),
    deliveryRequested: z.boolean(),
    address: z.string().trim().max(500).optional(),
    lat: z.number().min(-90).max(90).nullable().optional(),
    lng: z.number().min(-180).max(180).nullable().optional(),
    instructions: z.string().trim().max(500).optional(),
  })
  .superRefine((v, ctx) => {
    if (v.deliveryRequested && (v.address ?? '').length < 5) {
      ctx.addIssue({ code: 'custom', path: ['address'], message: 'Enter the delivery address' });
    }
  });
