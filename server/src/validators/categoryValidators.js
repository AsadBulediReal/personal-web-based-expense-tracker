import { z } from "zod";

export const categorySchema = z.object({
  body: z.object({
    name: z.string().min(2).max(80),
    type: z.enum(["expense", "income"]).optional(),
    color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
    icon: z.string().max(40).optional(),
    classification: z.enum(["needs", "wants", "savings", "salary", "freelance", "other_income"]).optional()
  })
});
