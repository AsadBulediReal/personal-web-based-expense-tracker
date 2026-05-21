import express from "express";
import { createExpense, deleteExpense, listExpenses, updateExpense } from "../controllers/expenseController.js";
import { protect } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validate.js";
import { expenseQuerySchema, expenseSchema, expenseUpdateSchema } from "../validators/expenseValidators.js";

const router = express.Router();

router.use(protect);
router.get("/", validate(expenseQuerySchema), listExpenses);
router.post("/", validate(expenseSchema), createExpense);
router.put("/:id", validate(expenseUpdateSchema), updateExpense);
router.delete("/:id", deleteExpense);

export default router;
