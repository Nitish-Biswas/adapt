import express from "express";
import multer from "multer";
import { Note } from "../models/Note.js";
import { Subject } from "../models/Subject.js";
import { requireAuth } from "../middleware/auth.js";
import { prepareFileForAnalysis } from "../services/documentService.js";
import { extractTopicsFromNote } from "../services/aiService.js";
import { createPresignedUpload, uploadNoteObject } from "../services/storageService.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { AppError } from "../utils/errors.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ["application/pdf", "image/png", "image/jpeg", "image/webp"];
    cb(allowed.includes(file.mimetype) ? null : new AppError("Only PDFs and images are supported"), allowed.includes(file.mimetype));
  }
});

export const noteRouter = express.Router();

noteRouter.use(requireAuth);

noteRouter.post(
  "/presign",
  asyncHandler(async (req, res) => {
    const { subjectId, filename, mimeType } = req.body;
    const subject = await Subject.findOne({ _id: subjectId, userId: req.user._id });
    if (!subject) throw new AppError("Subject not found", 404);

    res.json(await createPresignedUpload({ filename, mimeType, userId: req.user._id, subjectId }));
  })
);

noteRouter.post(
  "/:subjectId/upload",
  upload.single("note"),
  asyncHandler(async (req, res) => {
    const subject = await Subject.findOne({ _id: req.params.subjectId, userId: req.user._id });
    if (!subject) throw new AppError("Subject not found", 404);
    if (!req.file) throw new AppError("A PDF or image file is required");

    const storage = await uploadNoteObject({
      file: req.file,
      userId: req.user._id,
      subjectId: subject._id
    });
    const fileAnalysis = await prepareFileForAnalysis(req.file);
    const analysis = await extractTopicsFromNote({
      filename: req.file.originalname,
      mimeType: req.file.mimetype,
      text: fileAnalysis.text,
      imageDataUrl: fileAnalysis.imageDataUrl
    });

    const note = await Note.create({
      userId: req.user._id,
      subjectId: subject._id,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      size: req.file.size,
      s3Key: storage.key,
      publicUrl: storage.publicUrl,
      extractedTopics: analysis.topics,
      summary: analysis.summary
    });

    res.status(201).json({ note });
  })
);
