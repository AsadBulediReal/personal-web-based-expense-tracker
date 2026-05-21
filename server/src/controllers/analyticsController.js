import mongoose from "mongoose";
import Budget from "../models/Budget.js";
import Expense from "../models/Expense.js";

function startOfMonth(date = new Date()) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
}

function startOfWeek(date = new Date()) {
  const start = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = start.getUTCDay() || 7;
  start.setUTCDate(start.getUTCDate() - day + 1);
  return start;
}

async function summarize(user, start, end) {
  const userId = user._id;
  const totals = await Expense.aggregate([
    { $match: { user: userId, type: { $in: ["expense", "income"] }, date: { $gte: start, $lt: end } } },
    {
      $group: {
        _id: "$type",
        total: { $sum: "$amount" },
        count: { $sum: 1 }
      }
    }
  ]);

  const byCategory = await Expense.aggregate([
    { $match: { user: userId, type: "expense", date: { $gte: start, $lt: end } } },
    { $group: { _id: "$category", total: { $sum: "$amount" } } },
    { $lookup: { from: "categories", localField: "_id", foreignField: "_id", as: "category" } },
    { $unwind: "$category" },
    { $sort: { total: -1 } }
  ]);

  const dailyDeltas = await Expense.aggregate([
    { $match: { user: userId, type: { $in: ["expense", "income"] }, date: { $gte: start, $lt: end } } },
    {
      $group: {
        _id: { day: { $dateToString: { format: "%Y-%m-%d", date: "$date" } }, type: "$type" },
        total: { $sum: "$amount" }
      }
    },
    { $sort: { "_id.day": 1 } }
  ]);

  // Calculate starting balance at 'start'
  const initial = user.initialBalances instanceof Map ? Object.fromEntries(user.initialBalances) : (user.initialBalances || {});
  const totalInitial = Object.values(initial).reduce((sum, val) => sum + val, 0);

  const beforeTotals = await Expense.aggregate([
    { $match: { user: userId, type: { $in: ["expense", "income"] }, date: { $lt: start } } },
    {
      $group: {
        _id: "$type",
        total: { $sum: "$amount" }
      }
    }
  ]);

  const incomeBefore = beforeTotals.find((t) => t._id === "income")?.total || 0;
  const expenseBefore = beforeTotals.find((t) => t._id === "expense")?.total || 0;
  let runningBalance = totalInitial + incomeBefore - expenseBefore;

  const totalExpense = totals.find((item) => item._id === "expense")?.total || 0;
  const totalIncome = totals.find((item) => item._id === "income")?.total || 0;

  // Process daily deltas to add opening and closing balances
  const byDay = [];
  const days = [...new Set(dailyDeltas.map((d) => d._id.day))].sort();

  for (const day of days) {
    const inc = dailyDeltas.find((d) => d._id.day === day && d._id.type === "income")?.total || 0;
    const exp = dailyDeltas.find((d) => d._id.day === day && d._id.type === "expense")?.total || 0;

    const openingBalance = runningBalance;
    runningBalance += inc - exp;
    const closingBalance = runningBalance;

    byDay.push({
      date: day,
      income: inc,
      expenses: exp,
      openingBalance,
      closingBalance
    });
  }

  return {
    totals: {
      expenses: totalExpense,
      income: totalIncome,
      netCashFlow: totalIncome - totalExpense,
      transactionCount: totals.reduce((sum, item) => sum + item.count, 0)
    },
    byCategory: byCategory.map((item) => ({
      category: item.category.name,
      color: item.category.color,
      total: item.total
    })),
    byDay
  };
}

export async function weeklyAnalytics(req, res, next) {
  try {
    const start = startOfWeek();
    const end = new Date(start);
    end.setUTCDate(end.getUTCDate() + 7);
    res.json(await summarize(req.user, start, end));
  } catch (error) {
    next(error);
  }
}

export async function monthlyAnalytics(req, res, next) {
  try {
    const month = req.query.month ? new Date(`${req.query.month}-01T00:00:00.000Z`) : new Date();
    const start = startOfMonth(month);
    const end = new Date(start);
    end.setUTCMonth(end.getUTCMonth() + 1);
    const summary = await summarize(req.user, start, end);
    const budgets = await Budget.find({ user: req.user._id, month: start.toISOString().slice(0, 7) });
    const budgetLimit = budgets.reduce((sum, budget) => sum + budget.limit, 0);

    const { balances, breakdown } = await calculateBalances(req.user);

    // Calculate daily, weekly, and monthly scores
    const now = new Date();
    const todayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const todayEnd = new Date(todayStart);
    todayEnd.setUTCDate(todayEnd.getUTCDate() + 1);

    const weekStart = startOfWeek(now);
    const weekEnd = new Date(weekStart);
    weekEnd.setUTCDate(weekEnd.getUTCDate() + 7);

    const [dailySum, weeklySum] = await Promise.all([
      summarize(req.user, todayStart, todayEnd),
      summarize(req.user, weekStart, weekEnd)
    ]);

    const dailyBudget = budgetLimit / 30;
    const weeklyBudget = budgetLimit / 4.34; // Average weeks in a month

    const scores = {
      daily: calculateFinancialScore(dailySum.totals.expenses, dailySum.totals.income, dailyBudget),
      weekly: calculateFinancialScore(weeklySum.totals.expenses, weeklySum.totals.income, weeklyBudget),
      monthly: calculateFinancialScore(summary.totals.expenses, summary.totals.income, budgetLimit)
    };

    res.json({
      ...summary,
      balances,
      balanceBreakdown: breakdown,
      budget: {
        limit: budgetLimit,
        usedPercent: budgetLimit ? Math.round((summary.totals.expenses / budgetLimit) * 100) : 0
      },
      financialScore: scores // Return the scores object
    });
  } catch (error) {
    next(error);
  }
}

async function calculateBalances(user) {
  const transactions = await Expense.aggregate([
    { $match: { user: new mongoose.Types.ObjectId(user._id) } },
    {
      $facet: {
        incomes: [
          { $match: { type: "income" } },
          { $group: { _id: "$paymentMode", total: { $sum: "$amount" } } }
        ],
        expenses: [
          { $match: { type: "expense" } },
          { $group: { _id: "$paymentMode", total: { $sum: "$amount" } } }
        ],
        transfersOut: [
          { $match: { type: "transfer" } },
          { $group: { _id: "$transferFrom", total: { $sum: "$amount" } } }
        ],
        transfersIn: [
          { $match: { type: "transfer" } },
          { $group: { _id: "$transferTo", total: { $sum: "$amount" } } }
        ]
      }
    }
  ]);

  const results = transactions[0];
  console.log("Balance aggregation results:", JSON.stringify(results, null, 2));
  const balances = {};
  const breakdown = {};
  const modes = ["bank", "cash", "wallet", "card", "other"];

  const initial = user.initialBalances instanceof Map ? Object.fromEntries(user.initialBalances) : (user.initialBalances || {});

  modes.forEach((mode) => {
    const inc = results.incomes.find((i) => i._id === mode)?.total || 0;
    const exp = results.expenses.find((e) => e._id === mode)?.total || 0;
    const tOut = results.transfersOut.find((t) => t._id === mode)?.total || 0;
    const tIn = results.transfersIn.find((t) => t._id === mode)?.total || 0;

    const startBalance = initial[mode] || 0;
    balances[mode] = startBalance + inc - exp - tOut + tIn;
    breakdown[mode] = {
      in: startBalance + inc + tIn,
      out: exp + tOut
    };
  });

  return { balances, breakdown };
}

export async function yearlyAnalytics(req, res, next) {
  try {
    const year = Number(req.query.year || new Date().getUTCFullYear());
    const start = new Date(Date.UTC(year, 0, 1));
    const end = new Date(Date.UTC(year + 1, 0, 1));

    const byMonth = await Expense.aggregate([
      { $match: { user: req.user._id, type: { $in: ["expense", "income"] }, date: { $gte: start, $lt: end } } },
      {
        $group: {
          _id: { month: { $dateToString: { format: "%Y-%m", date: "$date" } }, type: "$type" },
          total: { $sum: "$amount" }
        }
      },
      { $sort: { "_id.month": 1 } }
    ]);

    const initial = req.user.initialBalances instanceof Map ? Object.fromEntries(req.user.initialBalances) : (req.user.initialBalances || {});
    const totalInitial = Object.values(initial).reduce((sum, val) => sum + val, 0);

    const beforeTotals = await Expense.aggregate([
      { $match: { user: req.user._id, type: { $in: ["expense", "income"] }, date: { $lt: start } } },
      {
        $group: {
          _id: "$type",
          total: { $sum: "$amount" }
        }
      }
    ]);

    const incomeBefore = beforeTotals.find((t) => t._id === "income")?.total || 0;
    const expenseBefore = beforeTotals.find((t) => t._id === "expense")?.total || 0;
    let runningBalance = totalInitial + incomeBefore - expenseBefore;

    const heatmapRaw = await Expense.aggregate([
      { $match: { user: req.user._id, date: { $gte: start, $lt: end } } },
      { $lookup: { from: "categories", localField: "category", foreignField: "_id", as: "category" } },
      { $unwind: { path: "$category", preserveNullAndEmptyArrays: true } },
      { $sort: { date: 1 } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$date" } },
          expensesTotal: { $sum: { $cond: [{ $eq: ["$type", "expense"] }, "$amount", 0] } },
          incomeTotal: { $sum: { $cond: [{ $eq: ["$type", "income"] }, "$amount", 0] } },
          count: { $sum: 1 },
          transactions: {
            $push: {
              id: "$_id",
              description: "$description",
              amount: "$amount",
              type: "$type",
              category: "$category.name",
              categoryColor: "$category.color",
              paymentMode: "$paymentMode",
              transferFrom: "$transferFrom",
              transferTo: "$transferTo"
            }
          }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    const heatmap = heatmapRaw.map((item) => {
      const openingBalance = runningBalance;
      runningBalance += item.incomeTotal - item.expensesTotal;
      const closingBalance = runningBalance;

      return {
        date: item._id,
        total: item.expensesTotal, // Keep 'total' as expenses for heatmap intensity
        income: item.incomeTotal,
        count: item.count,
        openingBalance,
        closingBalance,
        transactions: item.transactions
      };
    });

    res.json({
      byMonth: byMonth.map((item) => ({
        month: item._id.month,
        type: item._id.type,
        total: item.total
      })),
      heatmap
    });
  } catch (error) {
    next(error);
  }
}

function calculateFinancialScore(expenses, income, budgetLimit) {
  if (!income && !budgetLimit) {
    return expenses > 0 ? 0 : 100;
  }
  const savingsRate = income ? Math.max(0, (income - expenses) / income) : 0;
  const budgetScore = budgetLimit ? Math.max(0, 1 - expenses / budgetLimit) : 0.5;
  return Math.round(Math.min(100, Math.max(0, savingsRate * 45 + budgetScore * 45 + 10)));
}
