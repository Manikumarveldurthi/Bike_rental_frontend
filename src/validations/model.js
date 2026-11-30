import { z } from 'zod';

const money = (label) => z.coerce.number({ message: `${label} must be a number` }).min(0, `${label} cannot be negative`).max(10_000_000);

export const modelSchema = z.object({
  name: z.string().trim().min(2, 'Enter the bike name').max(120),
  brand: z.string().trim().min(1, 'Enter the brand').max(60),
  categoryId: z.coerce.number({ message: 'Choose a category' }).int().positive('Choose a category'),
  engineCc: z.coerce.number({ message: 'Enter the engine size' }).int().min(1, 'Enter the engine size').max(5000),
  transmission: z.enum(['MANUAL', 'AUTOMATIC']),
  fuelType: z.string().trim().min(1).max(20),
  mileageKmpl: z.string().optional(),
  description: z.string().max(2000).optional(),
  pricePerDay: money('Price'),
  securityDeposit: money('Deposit'),
  active: z.boolean(),
});

/** Form values -> API body. The server validates again; prices are the owner's, customers never send them. */
export const toModelRequest = (v) => ({
  categoryId: Number(v.categoryId), name: v.name.trim(), brand: v.brand.trim(), engineCc: Number(v.engineCc), transmission: v.transmission,
  fuelType: v.fuelType.trim().toUpperCase(), mileageKmpl: v.mileageKmpl ? Number(v.mileageKmpl) : null,
  description: v.description?.trim() || null, pricePerDay: Number(v.pricePerDay), securityDeposit: Number(v.securityDeposit), active: v.active,
});
