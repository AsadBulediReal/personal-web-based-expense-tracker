import Expense from "../models/Expense.js";
import User from "../models/User.js";
import { sendYesterdayExpenseReport } from "../services/dailyExpenseReportService.js";
import { isEmailConfigured } from "../services/emailService.js";
import { toCsv } from "../utils/csv.js";

export async function monthlyReport(req, res, next) {
  try {
    const month = req.query.month || new Date().toISOString().slice(0, 7);
    const start = new Date(`${month}-01T00:00:00.000Z`);
    const end = new Date(start);
    end.setUTCMonth(end.getUTCMonth() + 1);
    const expenses = await Expense.find({ user: req.user._id, date: { $gte: start, $lt: end } })
      .populate("category")
      .sort({ date: -1 });

    res.json({
      month,
      total: expenses.reduce((sum, item) => sum + (item.type === "expense" ? item.amount : 0), 0),
      count: expenses.length,
      expenses
    });
  } catch (error) {
    next(error);
  }
}

export async function exportReport(req, res, next) {
  try {
    const expenses = await Expense.find({ user: req.user._id }).populate("category").sort({ date: -1 });
    res.header("Content-Type", "text/csv");
    res.attachment("expense-report.csv");
    res.send(toCsv(expenses));
  } catch (error) {
    next(error);
  }
}

export async function getEmailSettings(req, res) {
  res.json({
    enabled: Boolean(req.user.dailyExpenseEmailEnabled),
    recipients: req.user.dailyExpenseEmailRecipients || [],
    smtpConfigured: isEmailConfigured()
  });
}

export async function updateEmailSettings(req, res, next) {
  try {
    const recipients = [...new Set(req.body.recipients || [])].map((email) => email.toLowerCase().trim()).filter(Boolean);
    const user = await User.findByIdAndUpdate(
      req.user._id,
      {
        dailyExpenseEmailEnabled: Boolean(req.body.enabled),
        dailyExpenseEmailRecipients: recipients
      },
      { new: true, runValidators: true }
    ).select("-password");

    res.json({
      enabled: Boolean(user.dailyExpenseEmailEnabled),
      recipients: user.dailyExpenseEmailRecipients || [],
      smtpConfigured: isEmailConfigured()
    });
  } catch (error) {
    next(error);
  }
}

export async function sendYesterdayReportNow(req, res, next) {
  try {
    const user = await User.findById(req.user._id);
    const result = await sendYesterdayExpenseReport(user);
    res.json({ message: "Yesterday expense report sent", result });
  } catch (error) {
    next(error);
  }
}
