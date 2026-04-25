import express from "express";
import jwt from "jsonwebtoken";
import { User } from "../models/User.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { AppError } from "../utils/errors.js";

export const authRouter = express.Router();

function signToken(user) {
  return jwt.sign({ sub: user._id }, process.env.JWT_SECRET, { expiresIn: "7d" });
}

authRouter.post(
  "/signup",
  asyncHandler(async (req, res) => {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      throw new AppError("Name, email, and password are required");
    }

    const existing = await User.findOne({ email });
    if (existing) throw new AppError("An account with this email already exists", 409);

    const user = await User.create({ name, email, password });
    res.status(201).json({ token: signToken(user), user: user.toSafeJSON() });
  })
);

authRouter.post(
  "/login",
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select("+password");

    if (!user || !(await user.comparePassword(password))) {
      throw new AppError("Invalid email or password", 401);
    }

    res.json({ token: signToken(user), user: user.toSafeJSON() });
  })
);

authRouter.get(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json({ user: req.user.toSafeJSON() });
  })
);

authRouter.patch(
  "/preferences",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { revisionTime, difficulty, dailyStudyMinutes, avatar } = req.body;

    req.user.preferences = {
      ...req.user.preferences.toObject(),
      ...(revisionTime ? { revisionTime } : {}),
      ...(difficulty ? { difficulty } : {}),
      ...(dailyStudyMinutes ? { dailyStudyMinutes } : {}),
      ...(avatar !== undefined ? { avatar } : {})
    };

    await req.user.save();
    res.json({ user: req.user.toSafeJSON() });
  })
);
