import mongoose from "mongoose";

const expenseSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    category: { type: mongoose.Schema.Types.ObjectId, ref: "Category" },
    date: { type: Date, required: true, index: true },
    description: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 0 },
    paymentMode: {
      type: String,
      enum: ["cash", "card", "bank", "wallet", "other"],
      default: "card"
    },
    type: { type: String, enum: ["expense", "income", "transfer"], default: "expense" },
    transferFrom: {
      type: String,
      enum: ["cash", "card", "bank", "wallet", "other"],
      default: "bank"
    },
    transferTo: {
      type: String,
      enum: ["cash", "card", "bank", "wallet", "other"],
      default: "cash"
    },
    classification: {
      type: String,
      enum: ["needs", "wants", "savings", "salary", "freelance", "other_income"],
      default: "needs"
    },
    notes: { type: String, default: "" },
    receiptUrl: { type: String, default: "" }
  },
  { timestamps: true }
);

expenseSchema.index({ user: 1, date: -1 });
expenseSchema.index({ user: 1, category: 1, date: -1 });

export default mongoose.model("Expense", expenseSchema);
