import { z } from "zod";

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/);

export const budgetSchema = z.object({
  body: z.object({
    category: objectId.optional().nullable(),
    month: z.string().regex(/^\d{4}-\d{2}$/),
    limit: z.coerce.number().nonnegative()
  })
});
