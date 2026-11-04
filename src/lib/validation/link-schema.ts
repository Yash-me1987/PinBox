import { z } from 'zod';

const safeWebUrl = z.string().url().refine((value) => {
  try { return ['http:', 'https:'].includes(new URL(value).protocol); } catch { return false; }
}, 'Only HTTP and HTTPS URLs are allowed.');

export const linkItemSchema = z.object({
  id: z.string().uuid(),
  displayId: z.string().min(1),
  url: safeWebUrl,
  normalizedUrl: z.string(),
  title: z.string().min(1),
  description: z.string().optional(),
  keywords: z.array(z.string()),
  platform: z.enum(['youtube', 'instagram', 'tiktok', 'pinterest', 'reddit', 'x', 'github', 'website']),
  categoryId: z.string().optional(),
  collectionId: z.string().optional(),
  purpose: z.enum(['future_reference', 'learn_this', 'try_later', 'project_inspiration', 'purchase_later', 'share']).optional(),
  notes: z.string().optional(),
  status: z.enum(['unreviewed', 'in_progress', 'reviewed', 'completed', 'archived']),
  createdAt: z.string(),
  updatedAt: z.string(),
  favorite: z.boolean().optional(),
  reminder: z.object({ enabled: z.boolean(), dueDate: z.string().optional(), intervalDays: z.number().int().min(1).max(365), status: z.enum(['pending', 'overdue', 'dismissed']) }).optional(),
});
