import { z } from 'zod';

const dateToday = new Date().toISOString().slice(0, 10);
export const ticketSchema = z.object({
  customerName: z.string().trim().min(1, 'Customer name is required.'),
  customerEmail: z.string().trim().email('Enter a valid customer email.'),
  category: z.enum(['Billing', 'Technical', 'Account', 'FeatureRequest', 'Other']),
  priority: z.enum(['Low', 'Medium', 'High']),
  status: z.enum(['Open', 'InProgress', 'Resolved']).optional(),
  description: z.string().trim().min(10, 'Description must be at least 10 characters.'),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Due date is required.').refine((value) => value >= dateToday, 'Due date cannot be in the past.'),
});
export const ticketPatchSchema = ticketSchema.partial().refine((value) => Object.keys(value).length > 0, 'Provide at least one field.');
