import Category from "../models/Category.js";

const defaults = [
  ["expense", "Housing", "#1d4ed8", "home", "needs"],
  ["expense", "Groceries", "#059669", "shopping-bag", "needs"],
  ["expense", "Transport", "#0891b2", "car", "needs"],
  ["expense", "Dining", "#dc2626", "utensils", "wants"],
  ["expense", "Shopping", "#7c3aed", "shirt", "wants"],
  ["expense", "Loan Payment", "#b45309", "landmark", "needs"],
  ["expense", "Money Given", "#be123c", "hand-coins", "wants"],
  ["expense", "Savings", "#ca8a04", "piggy-bank", "savings"],
  ["income", "Investments", "#ca8a04", "trending-up", "other_income"],
  ["income", "Gift", "#7c3aed", "gift", "other_income"],
  ["income", "Sold Item", "#16a085", "badge-dollar-sign", "other_income"],
  ["income", "Other Income", "#64748b", "circle-dollar-sign", "other_income"]
];

export async function listCategories(req, res, next) {
  try {
    await Category.updateMany({ user: req.user._id, type: { $exists: false } }, { $set: { type: "expense" } });

    for (const [type, name, color, icon, classification] of defaults) {
      const existing = await Category.findOne({ user: req.user._id, name });

      if (!existing) {
        await Category.create({
          user: req.user._id,
          type,
          name,
          color,
          icon,
          classification
        });
      }
    }

    const categories = await Category.find({ user: req.user._id }).sort({ type: 1, name: 1 });
    res.json(categories);
  } catch (error) {
    next(error);
  }
}

export async function createCategory(req, res, next) {
  try {
    const category = await Category.create({
      user: req.user._id,
      ...req.validated.body
    });
    res.status(201).json(category);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "Category already exists" });
    }
    next(error);
  }
}
