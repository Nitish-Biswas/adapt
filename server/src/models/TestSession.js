import mongoose from "mongoose";

const questionSchema = new mongoose.Schema(
  {
    prompt: { type: String, required: true },
    type: { type: String, enum: ["mcq", "short"], default: "mcq" },
    options: [{ type: String }],
    correctAnswer: { type: String, required: true },
    topic: { type: String, required: true },
    difficulty: { type: String, enum: ["Easy", "Medium", "Hard"], default: "Medium" }
  },
  { _id: true }
);

const answerSchema = new mongoose.Schema(
  {
    questionId: { type: mongoose.Schema.Types.ObjectId },
    response: { type: String, default: "" },
    correct: { type: Boolean, default: false },
    feedback: { type: String, default: "" }
  },
  { _id: false }
);

const testSessionSchema = new mongoose.Schema(
  {
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: "Subject", required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    date: { type: Date, default: Date.now },
    dateKey: { type: String, index: true },
    testMode: { type: String, enum: ["daily", "instant"], default: "daily", index: true },
    requestedQuestionCount: { type: Number, default: 4, min: 1, max: 30 },
    timeLimitMinutes: { type: Number, default: 10, min: 1, max: 180 },
    questions: [questionSchema],
    answers: [answerSchema],
    score: { type: Number, default: 0 },
    weakTopics: [{ type: String }],
    status: { type: String, enum: ["generated", "submitted"], default: "generated" }
  },
  { timestamps: true }
);

testSessionSchema.index(
  { subjectId: 1, userId: 1, testMode: 1, dateKey: 1 },
  {
    unique: true,
    partialFilterExpression: { testMode: "daily", dateKey: { $type: "string" } }
  }
);

export const TestSession = mongoose.model("TestSession", testSessionSchema);
