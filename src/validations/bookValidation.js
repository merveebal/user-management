import { z } from 'zod';

// CREATE işlemi için
export const createBookSchema = z.object({
  title: z.string().min(1, "Title is required"),
  author: z.string().min(1, "Author is required"),
  published_year: z.number().int("Published year must be an integer")
});

// UPDATE işlemi için (opsiyonel alanlar)
export const updateBookSchema = z.object({
  title: z.string().min(1).optional(),
  author: z.string().min(1).optional(),
  published_year: z.number().int().optional()
});
