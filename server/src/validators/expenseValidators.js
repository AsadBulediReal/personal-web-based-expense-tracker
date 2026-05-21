import { z } from "zod";

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/);
const account = z.enum(["cash", "card", "bank", "wallet", "other"]);

const expenseBodySchema = z.object({
  category: objectId.or(z.literal("")).optional(),
  date: z.coerce.date(),
  description: z.string().min(1).max(160),
  amount: z.coerce.number().positive(),
  paymentMode: account.optional(),
  type: z.enum(["expense", "income", "transfer"]).optional(),
  transferFrom: account.optional(),
  transferTo: account.optional(),
  classification: z.enum(["needs", "wants", "savings", "salary", "freelance", "other_income"]).optional(),
  notes: z.string().max(500).optional(),
  receiptUrl: z.string().url().optional().or(z.literal(""))
});

function validateTransferRules(data, ctx) {
  const type = data.body.type || "expense";

  if (type !== "transfer" && !data.body.category) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["body", "category"],
      message: "Category is required for income and expense transactions"
    });
  }

  const transferFrom = data.body.transferFrom || "bank";
  const transferTo = data.body.transferTo || "cash";

  if (type === "transfer" && transferFrom === transferTo) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["body", "transferTo"],
      message: "Transfer destination must be different from source"
    });
  }
}

export const expenseSchema = z.object({
  body: expenseBodySchema
}).superRefine((data, ctx) => {
  validateTransferRules(data, ctx);
});

export const expenseUpdateSchema = z.object({
  body: expenseBodySchema.partial(),
  params: z.object({ id: objectId })
}).superRefine((data, ctx) => {
  if (data.body.type) {
    validateTransferRules({ body: data.body }, ctx);
  }
});

export const expenseQuerySchema = z.object({
  query: z.object({
    search: z.string().optional(),
    category: z.string().optional(),
    from: z.string().optional(),
    to: z.string().optional(),
    type: z.enum(["expense", "income", "transfer"]).or(z.literal("")).optional()
  })
});
