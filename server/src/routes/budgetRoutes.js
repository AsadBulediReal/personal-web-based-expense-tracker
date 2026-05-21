import express from "express";
import { deleteBudget, listBudgets, upsertBudget } from "../controllers/budgetController.js";
import { protect } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validate.js";
import { budgetSchema } from "../validators/budgetValidators.js";

const router = express.Router();

router.use(protect);
router.get("/", listBudgets);
router.post("/", validate(budgetSchema), upsertBudget);
router.delete("/:id", deleteBudget);

export default router;
