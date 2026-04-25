import mongoose from "mongoose";

const topicMasterySchema = new mongoose.Schema(
  {
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: "Subject", required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    topic: { type: String, required: true },
    masteryScore: { type: Number, default: 50, min: 0, max: 100 },
    attempts: { type: Number, default: 0 },
    lastTestedAt: { type: Date }
  },
  { timestamps: true }
);

topicMasterySchema.index({ subjectId: 1, userId: 1, topic: 1 }, { unique: true });

export const TopicMastery = mongoose.model("TopicMastery", topicMasterySchema);
