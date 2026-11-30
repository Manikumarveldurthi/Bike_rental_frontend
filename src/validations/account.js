import { z } from 'zod';

export const profileSchema = z.object({ fullName: z.string().trim().min(2, 'Enter your full name').max(120) });

export const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password'),
    newPassword: z.string().min(8, 'At least 8 characters').max(72),
    confirm: z.string(),
  })
  .superRefine((v, ctx) => {
    if (v.newPassword !== v.confirm) ctx.addIssue({ code: 'custom', path: ['confirm'], message: 'Passwords do not match' });
    if (v.newPassword && v.newPassword === v.currentPassword) ctx.addIssue({ code: 'custom', path: ['newPassword'], message: 'Choose a different password' });
  });
