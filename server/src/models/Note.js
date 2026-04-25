import mongoose from "mongoose";

const extractedTopicSchema = new mongoose.Schema(
  {
    topic: { type: String, required: true },
    subtopics: [{ type: String }],
    keyConcepts: [{ type: String }],
    confidence: { type: Number, default: 0.75 }
  },
  { _id: false }
);

const noteSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: "Subject", required: true, index: true },
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    s3Key: { type: String, required: true },
    publicUrl: { type: String, default: "" },
    uploadDate: { type: Date, default: Date.now },
    extractedTopics: [extractedTopicSchema],
    summary: { type: String, default: "" }
  },
  { timestamps: true }
);

export const Note = mongoose.model("Note", noteSchema);
