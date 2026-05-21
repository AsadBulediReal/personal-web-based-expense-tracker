import bcrypt from "bcryptjs";
import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 8 },
    currency: { type: String, default: "USD" },
    monthlyIncomeTarget: { type: Number, default: 0 },
    initialBalances: {
      type: Map,
      of: Number,
      default: {
        bank: 0,
        cash: 0,
        wallet: 0,
        card: 0,
        other: 0
      }
    },
    dailyExpenseEmailEnabled: { type: Boolean, default: false },
    dailyExpenseEmailRecipients: [{ type: String, lowercase: true, trim: true }]
  },
  { timestamps: true }
);

userSchema.pre("save", async function hashPassword(next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

export default mongoose.model("User", userSchema);
