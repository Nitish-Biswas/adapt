import express from "express";
import { Note } from "../models/Note.js";
import { Subject } from "../models/Subject.js";
import { TestSession } from "../models/TestSession.js";
import { TopicMastery } from "../models/TopicMastery.js";
import { requireAuth } from "../middleware/auth.js";
import { generateAdaptiveTest } from "../services/aiService.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { AppError } from "../utils/errors.js";
import { getDateKey, isRevisionWindowActive } from "../utils/revision.js";

export const testRouter = express.Router();

testRouter.use(requireAuth);

function clampNumber(value, fallback, min, max) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;

  return Math.max(min, Math.min(max, Math.round(parsed)));
}

testRouter.post(
  "/:subjectId/generate",
  asyncHandler(async (req, res) => {
    const subject = await Subject.findOne({ _id: req.params.subjectId, userId: req.user._id });
    if (!subject) throw new AppError("Subject not found", 404);

    const testMode = req.body.mode === "instant" ? "instant" : "daily";
    const dateKey = getDateKey();
    const defaultDailyCount = Math.max(4, Math.min(12, Math.round((req.user.preferences.dailyStudyMinutes || 45) / 8)));
    const requestedQuestionCount = clampNumber(
      req.body.questionCount,
      testMode === "instant" ? 4 : defaultDailyCount,
      1,
      30
    );
    const timeLimitMinutes = clampNumber(req.body.timeLimitMinutes, testMode === "instant" ? 10 : 30, 1, 180);

    if (testMode === "daily") {
      if (!isRevisionWindowActive(req.user.preferences.revisionTime)) {
        throw new AppError("Daily revision opens during your revision window", 403);
      }

      const existingDaily = await TestSession.findOne({
        subjectId: subject._id,
        userId: req.user._id,
        testMode: "daily",
        dateKey
      });

      if (existingDaily?.status === "submitted") {
        throw new AppError("Daily revision already completed for this subject today", 409);
      }

      if (existingDaily) {
        return res.status(200).json({ testSession: existingDaily });
      }
    }

    const recentInstantSessions =
      testMode === "instant"
        ? await TestSession.find({
            subjectId: subject._id,
            userId: req.user._id,
            testMode: "instant"
          })
            .sort({ createdAt: -1 })
            .limit(5)
            .lean()
        : [];
    const notes = await Note.find({ subjectId: subject._id, userId: req.user._id });
    const mastery = await TopicMastery.find({ subjectId: subject._id, userId: req.user._id });
    const questions = await generateAdaptiveTest({
      subject,
      notes,
      mastery,
      preferences: req.user.preferences,
      testMode,
      requestedQuestionCount,
      recentQuestions: recentInstantSessions.flatMap((session) =>
        session.questions.map((question) => question.prompt)
      )
    });

    const testSession = await TestSession.create({
      userId: req.user._id,
      subjectId: subject._id,
      testMode,
      dateKey,
      requestedQuestionCount,
      timeLimitMinutes,
      questions
    });

    res.status(201).json({ testSession });
  })
);

testRouter.post(
  "/:testId/submit",
  asyncHandler(async (req, res) => {
    const testSession = await TestSession.findOne({ _id: req.params.testId, userId: req.user._id });
    if (!testSession) throw new AppError("Test session not found", 404);
    if (testSession.status === "submitted") throw new AppError("This test has already been submitted");

    const submitted = Array.isArray(req.body.answers) ? req.body.answers : [];
    const answerMap = new Map(submitted.map((answer) => [String(answer.questionId), String(answer.response || "").trim()]));

    let correctCount = 0;
    const topicStats = new Map();

    testSession.answers = testSession.questions.map((question) => {
      const response = answerMap.get(String(question._id)) || "";
      const correct =
        question.type === "short"
          ? response.length >= 24
          : response.toLowerCase() === question.correctAnswer.toLowerCase();

      if (correct) correctCount += 1;

      const current = topicStats.get(question.topic) || { correct: 0, total: 0 };
      topicStats.set(question.topic, {
        correct: current.correct + (correct ? 1 : 0),
        total: current.total + 1
      });

      return {
        questionId: question._id,
        response,
        correct,
        feedback: correct ? "Solid recall." : `Review ${question.topic} before the next session.`
      };
    });

    testSession.score = Math.round((correctCount / Math.max(testSession.questions.length, 1)) * 100);
    testSession.weakTopics = [...topicStats.entries()]
      .filter(([, stat]) => stat.correct / stat.total < 0.65)
      .map(([topic]) => topic);
    testSession.status = "submitted";
    await testSession.save();

    await Promise.all(
      [...topicStats.entries()].map(([topic, stat]) => {
        const topicScore = Math.round((stat.correct / stat.total) * 100);
        return TopicMastery.findOneAndUpdate(
          { subjectId: testSession.subjectId, userId: req.user._id, topic },
          {
            $set: {
              masteryScore: topicScore,
              lastTestedAt: new Date()
            },
            $inc: { attempts: stat.total }
          },
          { upsert: true, new: true }
        );
      })
    );

    res.json({ testSession });
  })
);
