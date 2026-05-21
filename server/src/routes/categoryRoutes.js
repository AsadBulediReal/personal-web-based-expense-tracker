import express from "express";
import { createCategory, listCategories } from "../controllers/categoryController.js";
import { protect } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validate.js";
import { categorySchema } from "../validators/categoryValidators.js";

const router = express.Router();

router.use(protect);
router.get("/", listCategories);
router.post("/", validate(categorySchema), createCategory);

export default router;
