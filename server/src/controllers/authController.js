import User from "../models/User.js";
import { signToken } from "../utils/jwt.js";

function authPayload(user) {
  return {
    token: signToken(user._id),
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      currency: user.currency,
      initialBalances: user.initialBalances
    }
  };
}

export async function signup(req, res, next) {
  try {
    const { name, email, password, currency } = req.validated.body;
    const existing = await User.findOne({ email });

    if (existing) {
      return res.status(409).json({ message: "Email is already registered" });
    }

    const user = await User.create({ name, email, password, currency });
    res.status(201).json(authPayload(user));
  } catch (error) {
    next(error);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.validated.body;
    const user = await User.findOne({ email });

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    res.json(authPayload(user));
  } catch (error) {
    next(error);
  }
}

export async function logout(_req, res) {
  res.json({ message: "Logged out" });
}

export async function me(req, res) {
  res.json({ user: req.user });
}

export async function updateMe(req, res, next) {
  try {
    const { name, currency, monthlyIncomeTarget, initialBalances } = req.body;
    const user = await User.findById(req.user._id);

    if (name) user.name = name;
    if (currency) user.currency = currency;
    if (monthlyIncomeTarget !== undefined) user.monthlyIncomeTarget = monthlyIncomeTarget;
    if (initialBalances) {
      Object.keys(initialBalances).forEach((key) => {
        user.initialBalances.set(key, initialBalances[key]);
      });
    }

    await user.save();
    res.json({ user });
  } catch (error) {
    next(error);
  }
}
