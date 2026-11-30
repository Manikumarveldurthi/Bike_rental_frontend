import { z } from 'zod';

const toDate = (d, t) => new Date(`${d}T${t}`);

export const searchSchema = z
  .object({
    pickupDate: z.string().min(1, 'Pick a date'),
    pickupTime: z.string().min(1, 'Pick a time'),
    returnDate: z.string().min(1, 'Pick a date'),
    returnTime: z.string().min(1, 'Pick a time'),
    location: z.string().trim().min(2, 'Enter a pickup / delivery location'),
  })
  .superRefine((v, ctx) => {
    if (!v.pickupDate || !v.pickupTime || !v.returnDate || !v.returnTime) return;
    const start = toDate(v.pickupDate, v.pickupTime);
    const end = toDate(v.returnDate, v.returnTime);
    if (start < new Date()) ctx.addIssue({ code: 'custom', path: ['pickupDate'], message: 'Pickup must be in the future' });
    if (end <= start) ctx.addIssue({ code: 'custom', path: ['returnDate'], message: 'Return must be after pickup' });
  });

/** Local business-time strings (backend interprets them in the configured business timezone). */
export const toSearchParams = (v) => ({
  pickup: `${v.pickupDate}T${v.pickupTime}`,
  return: `${v.returnDate}T${v.returnTime}`,
  location: v.location,
});
