import Expense from "../models/Expense.js";

function buildExpenseQuery(userId, query) {
  const filter = { user: userId };

  if (query.search) {
    filter.description = { $regex: query.search, $options: "i" };
  }
  if (query.category) filter.category = query.category;
  if (query.type) filter.type = query.type;
  if (query.from || query.to) {
    filter.date = {};
    if (query.from) filter.date.$gte = new Date(query.from);
    if (query.to) filter.date.$lte = new Date(query.to);
  }

  return filter;
}

export async function listExpenses(req, res, next) {
  try {
    const expenses = await Expense.find(buildExpenseQuery(req.user._id, req.validated.query))
      .populate("category")
      .sort({ date: -1, createdAt: -1 })
      .limit(500);
    res.json(expenses);
  } catch (error) {
    next(error);
  }
}

export async function createExpense(req, res, next) {
  try {
    const body = { ...req.validated.body };
    if (body.type === "transfer") {
      delete body.category;
      body.paymentMode = body.transferFrom || "bank";
      body.classification = "needs";
    }

    const expense = await Expense.create({
      user: req.user._id,
      ...body
    });
    await expense.populate("category");
    res.status(201).json(expense);
  } catch (error) {
    next(error);
  }
}

export async function updateExpense(req, res, next) {
  try {
    const body = { ...req.validated.body };
    if (body.type === "transfer") {
      delete body.category;
      body.paymentMode = body.transferFrom || "bank";
      body.classification = "needs";
    }
    const update = body.type === "transfer" ? { $set: body, $unset: { category: "" } } : body;

    const expense = await Expense.findOneAndUpdate(
      { _id: req.validated.params.id, user: req.user._id },
      update,
      { new: true, runValidators: true }
    ).populate("category");

    if (!expense) return res.status(404).json({ message: "Expense not found" });
    res.json(expense);
  } catch (error) {
    next(error);
  }
}

export async function deleteExpense(req, res, next) {
  try {
    const expense = await Expense.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!expense) return res.status(404).json({ message: "Expense not found" });
    res.json({ message: "Expense deleted" });
  } catch (error) {
    next(error);
  }
}
