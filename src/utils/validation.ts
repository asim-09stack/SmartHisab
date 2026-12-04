import { z } from 'zod';

/** Shared Zod schemas for form validation. */

export const amountRupeesSchema = z
  .string()
  .trim()
  .regex(/^\d+(\.\d{1,2})?$/, 'Invalid amount')
  .refine((v) => Number(v) > 0, 'Amount must be greater than zero');

export const customerFormSchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  phone: z.string().trim().optional(),
  address: z.string().trim().optional(),
  notes: z.string().trim().optional(),
});

export const businessFormSchema = z.object({
  name: z.string().trim().min(1).or(z.literal('')),
  businessType: z.enum([
    'kirana',
    'retail',
    'clothing',
    'electronics',
    'hardware',
    'restaurant',
    'other',
  ]),
});
