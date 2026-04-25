import bcrypt from "bcryptjs";
import mongoose from "mongoose";

const preferencesSchema = new mongoose.Schema(
  {
    revisionTime: { type: String, default: "18:00" },
    difficulty: {
      type: String,
      enum: ["Easy", "Medium", "Hard"],
      default: "Medium"
    },
    dailyStudyMinutes: { type: Number, default: 45, min: 10, max: 360 },
    avatar: { type: String, default: "" }
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6, select: false },
    preferences: { type: preferencesSchema, default: () => ({}) }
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

userSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    preferences: this.preferences
  };
};

export const User = mongoose.model("User", userSchema);
