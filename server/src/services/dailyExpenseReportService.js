import Expense from "../models/Expense.js";
import User from "../models/User.js";
import { sendEmail } from "./emailService.js";

function startOfYesterday(now = new Date()) {
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  start.setUTCDate(start.getUTCDate() - 1);
  return start;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function formatCurrency(value, currencyCode) {
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency: currencyCode || "USD",
    maximumFractionDigits: 0
  }).format(value || 0);
}

async function getYesterdayExpenseData(user) {
  const start = startOfYesterday();
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 1);

  const expenses = await Expense.find({
    user: user._id,
    type: "expense",
    date: { $gte: start, $lt: end }
  })
    .populate("category")
    .sort({ date: 1, createdAt: 1 });

  const total = expenses.reduce((sum, expense) => sum + expense.amount, 0);
  const byCategory = new Map();

  for (const expense of expenses) {
    const name = expense.category?.name || "Uncategorized";
    byCategory.set(name, (byCategory.get(name) || 0) + expense.amount);
  }

  return {
    date: start.toISOString().slice(0, 10),
    total,
    expenses,
    byCategory: Array.from(byCategory, ([name, amount]) => ({ name, amount })).sort((a, b) => b.amount - a.amount)
  };
}

function buildReportEmail(user, data) {
  const currencyCode = user.currency || "USD";
  const subject = `Yesterday's expense report - ${data.date}`;
  const categoryRows = data.byCategory
    .map((category) => `<li>${escapeHtml(category.name)}: <strong>${formatCurrency(category.amount, currencyCode)}</strong></li>`)
    .join("");
  const expenseRows = data.expenses
    .map(
      (expense) => `
        <tr>
          <td style="padding:8px;border-bottom:1px solid #e5e7eb;">${escapeHtml(expense.description)}</td>
          <td style="padding:8px;border-bottom:1px solid #e5e7eb;">${escapeHtml(expense.category?.name || "Uncategorized")}</td>
          <td style="padding:8px;border-bottom:1px solid #e5e7eb;">${escapeHtml(expense.paymentMode)}</td>
          <td style="padding:8px;border-bottom:1px solid #e5e7eb;text-align:right;"><strong>${formatCurrency(expense.amount, currencyCode)}</strong></td>
        </tr>
      `
    )
    .join("");
  const emptyMessage = `<p style="color:#64748b;">No expenses were logged yesterday.</p>`;

  const html = `
    <div style="font-family:Arial,sans-serif;color:#17202a;line-height:1.5;">
      <h2 style="margin:0 0 4px;">Yesterday's Expense Report</h2>
      <p style="margin:0 0 16px;color:#64748b;">${escapeHtml(data.date)}</p>
      <div style="padding:14px 16px;background:#f8fafc;border:1px solid #e5e7eb;border-radius:8px;margin-bottom:16px;">
        <div style="font-size:13px;color:#64748b;">Total spent</div>
        <div style="font-size:26px;font-weight:700;">${formatCurrency(data.total, currencyCode)}</div>
        <div style="font-size:13px;color:#64748b;">${data.expenses.length} expense${data.expenses.length === 1 ? "" : "s"} logged</div>
      </div>
      <h3>Category summary</h3>
      ${data.byCategory.length ? `<ul>${categoryRows}</ul>` : emptyMessage}
      <h3>Expense details</h3>
      ${
        data.expenses.length
          ? `<table style="width:100%;border-collapse:collapse;">
              <thead>
                <tr>
                  <th style="text-align:left;padding:8px;border-bottom:2px solid #cbd5e1;">Description</th>
                  <th style="text-align:left;padding:8px;border-bottom:2px solid #cbd5e1;">Category</th>
                  <th style="text-align:left;padding:8px;border-bottom:2px solid #cbd5e1;">Payment</th>
                  <th style="text-align:right;padding:8px;border-bottom:2px solid #cbd5e1;">Amount</th>
                </tr>
              </thead>
              <tbody>${expenseRows}</tbody>
            </table>`
          : emptyMessage
      }
    </div>
  `;

  const text = [
    `Yesterday's Expense Report - ${data.date}`,
    `Total spent: ${formatCurrency(data.total, currencyCode)}`,
    `${data.expenses.length} expense${data.expenses.length === 1 ? "" : "s"} logged`,
    "",
    "Category summary:",
    ...(data.byCategory.length ? data.byCategory.map((item) => `- ${item.name}: ${formatCurrency(item.amount, currencyCode)}`) : ["- No expenses logged"]),
    "",
    "Expense details:",
    ...(data.expenses.length
      ? data.expenses.map((expense) => `- ${expense.description} | ${expense.category?.name || "Uncategorized"} | ${expense.paymentMode} | ${formatCurrency(expense.amount, currencyCode)}`)
      : ["- No expenses logged"])
  ].join("\n");

  return { subject, html, text };
}

export async function sendYesterdayExpenseReport(user) {
  const recipients = user.dailyExpenseEmailRecipients || [];

  if (!recipients.length) {
    throw new Error("Add at least one report recipient email");
  }

  const data = await getYesterdayExpenseData(user);
  const message = buildReportEmail(user, data);

  await sendEmail({
    to: recipients,
    ...message
  });

  return {
    date: data.date,
    total: data.total,
    count: data.expenses.length,
    recipients
  };
}

export async function sendScheduledDailyExpenseReports() {
  const users = await User.find({
    dailyExpenseEmailEnabled: true,
    dailyExpenseEmailRecipients: { $exists: true, $ne: [] }
  });

  const results = [];

  for (const user of users) {
    try {
      results.push({ user: user._id, status: "sent", result: await sendYesterdayExpenseReport(user) });
    } catch (error) {
      results.push({ user: user._id, status: "failed", message: error.message });
    }
  }

  return results;
}
