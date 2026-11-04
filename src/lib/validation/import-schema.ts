import { z } from 'zod';
import { linkItemSchema } from './link-schema';

const categorySchema = z.object({ id: z.string().min(1), name: z.string().trim().min(1).max(120), createdAt: z.string().datetime().or(z.string().min(1)) });
const collectionSchema = z.object({ id: z.string().min(1), name: z.string().trim().min(1).max(120), description: z.string().max(2000).optional(), createdAt: z.string().datetime().or(z.string().min(1)) });

export const importBackupSchema = z.object({
  version: z.number().int().min(1).max(1),
  exportedAt: z.string().min(1),
  data: z.object({
    links: z.array(linkItemSchema).max(100000),
    categories: z.array(categorySchema).max(10000).optional(),
    collections: z.array(collectionSchema).max(10000).optional(),
  }).strict(),
}).strict();
