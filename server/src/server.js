import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import { fileURLToPath } from "url";
import path from "path";
import { connectDatabase } from "./config/db.js";
import { authRouter } from "./routes/auth.js";
import { noteRouter } from "./routes/notes.js";
import { reportRouter } from "./routes/reports.js";
import { subjectRouter } from "./routes/subjects.js";
import { testRouter } from "./routes/tests.js";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = process.env.PORT || 4000;

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true
  })
);
app.use(express.json({ limit: "2mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "adapt-api" });
});

app.use("/api/auth", authRouter);
app.use("/api/subjects", subjectRouter);
app.use("/api/notes", noteRouter);
app.use("/api/tests", testRouter);
app.use("/api/reports", reportRouter);

// --- Serve React client in production ---
const clientDist = path.join(__dirname, "../../client/dist");
app.use(express.static(clientDist));

// Catch-all: serve index.html for any non-API route (client-side routing)
app.get("*", (_req, res, next) => {
  const indexPath = path.join(clientDist, "index.html");
  res.sendFile(indexPath, (err) => {
    if (err) next(); // fall through to 404 handler if file doesn't exist
  });
});

app.use((req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
});

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(error.statusCode || 500).json({
    message: error.message || "Something went wrong"
  });
});

connectDatabase()
  .then(() => {
    app.listen(port, () => {
      console.log(`API listening on http://localhost:${port}`);
    });
  })
  .catch((error) => {
    console.error("Failed to start API", error);
    process.exit(1);
  });
