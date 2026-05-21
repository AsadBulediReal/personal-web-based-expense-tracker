import Budget from "../models/Budget.js";
import Expense from "../models/Expense.js";

export async function listBudgets(req, res, next) {
  try {
    const month = req.query.month || new Date().toISOString().slice(0, 7);
    const start = new Date(`${month}-01T00:00:00.000Z`);
    const end = new Date(start);
    end.setUTCMonth(end.getUTCMonth() + 1);

    const budgets = await Budget.find({ user: req.user._id, month }).populate("category").sort({ createdAt: -1 });
    const spending = await Expense.aggregate([
      { $match: { user: req.user._id, type: "expense", date: { $gte: start, $lt: end } } },
      {
        $facet: {
          byCategory: [{ $group: { _id: "$category", spent: { $sum: "$amount" } } }],
          total: [{ $group: { _id: null, spent: { $sum: "$amount" } } }]
        }
      }
    ]);

    const results = spending[0];
    const spentByCategory = new Map(results.byCategory.map((item) => [String(item._id), item.spent]));
    const totalSpent = results.total[0]?.spent || 0;

    res.json(
      budgets.map((budget) => ({
        ...budget.toObject(),
        spent: budget.category ? spentByCategory.get(String(budget.category._id)) || 0 : totalSpent
      }))
    );
  } catch (error) {
    next(error);
  }
}

export async function upsertBudget(req, res, next) {
  try {
    const { category, month, limit } = req.validated.body;
    const budget = await Budget.findOneAndUpdate(
      {
        user: req.user._id,
        category: category || null,
        month
      },
      { user: req.user._id, category: category || null, month, limit },
      { upsert: true, new: true, runValidators: true }
    ).populate("category");

    res.status(201).json(budget);
  } catch (error) {
    next(error);
  }
}

export async function deleteBudget(req, res, next) {
  try {
    const budget = await Budget.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!budget) return res.status(404).json({ message: "Budget not found" });
    res.json({ message: "Budget deleted successfully" });
  } catch (error) {
    next(error);
  }
}
