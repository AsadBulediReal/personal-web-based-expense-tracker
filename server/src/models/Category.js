import mongoose from "mongoose";

const categorySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true },
    type: { type: String, enum: ["expense", "income"], default: "expense", index: true },
    color: { type: String, default: "#2563eb" },
    icon: { type: String, default: "tag" },
    classification: {
      type: String,
      enum: ["needs", "wants", "savings", "salary", "freelance", "other_income"],
      default: "needs"
    }
  },
  { timestamps: true }
);

categorySchema.index({ user: 1, name: 1, type: 1 }, { unique: true });

export default mongoose.model("Category", categorySchema);
