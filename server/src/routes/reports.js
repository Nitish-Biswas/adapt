import express from "express";
import { Subject } from "../models/Subject.js";
import { TestSession } from "../models/TestSession.js";
import { TopicMastery } from "../models/TopicMastery.js";
import { requireAuth } from "../middleware/auth.js";
import { summarizePerformance } from "../services/aiService.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { AppError } from "../utils/errors.js";

export const reportRouter = express.Router();

reportRouter.use(requireAuth);

function buildTopicAccuracy(sessions) {
  const topicStats = new Map();

  sessions.forEach((session) => {
    const answerMap = new Map(
      session.answers.map((answer) => [String(answer.questionId), Boolean(answer.correct)])
    );

    session.questions.forEach((question) => {
      const key = String(question._id);
      if (!answerMap.has(key)) return;

      const current = topicStats.get(question.topic) || { correct: 0, total: 0 };
      topicStats.set(question.topic, {
        correct: current.correct + (answerMap.get(key) ? 1 : 0),
        total: current.total + 1
      });
    });
  });

  return [...topicStats.entries()]
    .map(([topic, stats]) => ({
      topic,
      accuracy: Math.round((stats.correct / Math.max(stats.total, 1)) * 100),
      attempts: stats.total
    }))
    .sort((a, b) => a.accuracy - b.accuracy);
}

function buildScoreDistribution(sessions) {
  const buckets = [
    { range: "0-49", min: 0, max: 49, count: 0 },
    { range: "50-69", min: 50, max: 69, count: 0 },
    { range: "70-84", min: 70, max: 84, count: 0 },
    { range: "85-100", min: 85, max: 100, count: 0 }
  ];

  sessions.forEach((session) => {
    const bucket = buckets.find((item) => session.score >= item.min && session.score <= item.max);
    if (bucket) bucket.count += 1;
  });

  return buckets.map(({ range, count }) => ({ range, count }));
}

function buildSummary(sessions) {
  const scores = sessions.map((session) => session.score);
  const latestScore = scores.at(-1) ?? null;
  const firstScore = scores.at(0) ?? null;
  const averageScore = scores.length
    ? Math.round(scores.reduce((total, score) => total + score, 0) / scores.length)
    : null;

  return {
    testsCompleted: sessions.length,
    averageScore,
    bestScore: scores.length ? Math.max(...scores) : null,
    latestScore,
    improvement: latestScore !== null && firstScore !== null ? latestScore - firstScore : null
  };
}

reportRouter.get(
  "/:subjectId",
  asyncHandler(async (req, res) => {
    const subject = await Subject.findOne({ _id: req.params.subjectId, userId: req.user._id });
    if (!subject) throw new AppError("Subject not found", 404);

    const [sessions, mastery] = await Promise.all([
      TestSession.find({ subjectId: subject._id, userId: req.user._id, status: "submitted" }).sort({ date: 1 }).lean(),
      TopicMastery.find({ subjectId: subject._id, userId: req.user._id }).sort({ masteryScore: 1 }).lean()
    ]);

    const weakAreas = mastery.filter((item) => item.masteryScore < 65);
    const insight = await summarizePerformance({
      subject,
      sessions,
      weakTopics: weakAreas.map((item) => item.topic)
    });

    res.json({
      subject,
      scores: sessions.map((session) => ({
        date: session.date,
        score: session.score
      })),
      weakAreas,
      topicAccuracy: buildTopicAccuracy(sessions),
      scoreDistribution: buildScoreDistribution(sessions),
      summary: buildSummary(sessions),
      insight
    });
  })
);
