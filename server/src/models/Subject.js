import mongoose from "mongoose";

const subjectSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true },
    semester: { type: String, required: true, trim: true },
    color: { type: String, default: "#b7791f" }
  },
  { timestamps: true }
);

export const Subject = mongoose.model("Subject", subjectSchema);
