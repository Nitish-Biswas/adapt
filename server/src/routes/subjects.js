import express from "express";
import { Note } from "../models/Note.js";
import { Subject } from "../models/Subject.js";
import { TestSession } from "../models/TestSession.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { AppError } from "../utils/errors.js";
import { getDateKey, isRevisionWindowActive } from "../utils/revision.js";

export const subjectRouter = express.Router();

subjectRouter.use(requireAuth);

subjectRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const subjects = await Subject.find({ userId: req.user._id }).sort({ createdAt: -1 }).lean();
    const ids = subjects.map((subject) => subject._id);
    const todayKey = getDateKey();
    const revisionWindowActive = isRevisionWindowActive(req.user.preferences.revisionTime);
    const notes = await Note.aggregate([
      { $match: { subjectId: { $in: ids } } },
      { $sort: { uploadDate: -1 } },
      {
        $group: {
          _id: "$subjectId",
          lastUploadDate: { $first: "$uploadDate" },
          noteCount: { $sum: 1 }
        }
      }
    ]);
    const tests = await TestSession.aggregate([
      { $match: { subjectId: { $in: ids }, status: "submitted" } },
      { $sort: { date: -1 } },
      {
        $group: {
          _id: "$subjectId",
          latestScore: { $first: "$score" },
          testCount: { $sum: 1 }
        }
      }
    ]);
    const dailySessions = await TestSession.find({
      subjectId: { $in: ids },
      userId: req.user._id,
      testMode: "daily",
      dateKey: todayKey
    }).lean();

    const noteMap = new Map(notes.map((item) => [String(item._id), item]));
    const testMap = new Map(tests.map((item) => [String(item._id), item]));
    const dailyMap = new Map(dailySessions.map((item) => [String(item.subjectId), item]));

    res.json({
      subjects: subjects.map((subject) => {
        const dailySession = dailyMap.get(String(subject._id));

        return {
          ...subject,
          lastUploadDate: noteMap.get(String(subject._id))?.lastUploadDate || null,
          noteCount: noteMap.get(String(subject._id))?.noteCount || 0,
          latestScore: testMap.get(String(subject._id))?.latestScore ?? null,
          testCount: testMap.get(String(subject._id))?.testCount || 0,
          dailyRevision: {
            active: revisionWindowActive,
            status: dailySession?.status || "available",
            testSessionId: dailySession?._id || null
          }
        };
      })
    });
  })
);

subjectRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const { name, semester, color } = req.body;
    if (!name || !semester) throw new AppError("Subject name and semester are required");

    const subject = await Subject.create({
      name,
      semester,
      color: color || "#b7791f",
      userId: req.user._id
    });

    res.status(201).json({ subject });
  })
);

subjectRouter.get(
  "/:subjectId",
  asyncHandler(async (req, res) => {
    const subject = await Subject.findOne({ _id: req.params.subjectId, userId: req.user._id });
    if (!subject) throw new AppError("Subject not found", 404);

    const [notes, dailySession] = await Promise.all([
      Note.find({ subjectId: subject._id, userId: req.user._id }).sort({ uploadDate: -1 }),
      TestSession.findOne({
        subjectId: subject._id,
        userId: req.user._id,
        testMode: "daily",
        dateKey: getDateKey()
      }).lean()
    ]);

    res.json({
      subject,
      notes,
      dailyRevision: {
        active: isRevisionWindowActive(req.user.preferences.revisionTime),
        status: dailySession?.status || "available",
        testSessionId: dailySession?._id || null
      }
    });
  })
);
