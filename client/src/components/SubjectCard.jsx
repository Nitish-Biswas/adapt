import React from "react";
import { BarChart3, BookMarked, FileUp, Sparkles, Zap } from "lucide-react";
import { Link } from "react-router-dom";

function formatDate(date) {
  if (!date) return "No uploads yet";
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(date));
}

function getDailyRevisionLabel(dailyRevision) {
  if (dailyRevision?.status === "submitted") return "Done";
  if (dailyRevision?.status === "generated") return "Continue";
  return "Revise";
}

export default function SubjectCard({ subject, onUpload }) {
  const dailyRevision = subject.dailyRevision || {};
  const dailyAvailable = dailyRevision.active && dailyRevision.status !== "submitted";

  return (
    <article className="subject-card" style={{ "--accent": subject.color }}>
      <div className="subject-card-top">
        <span className="subject-chip">{subject.semester}</span>
        <span className={`revision-pill ${dailyAvailable ? "active" : ""}`}>
          <Sparkles size={14} />
          {dailyRevision.status === "submitted"
            ? "Daily done"
            : dailyRevision.active
              ? "Revision active"
              : "Waiting window"}
        </span>
      </div>
      <Link className="subject-title" to={`/subjects/${subject._id}`}>
        <BookMarked size={22} />
        {subject.name}
      </Link>
      <dl className="subject-stats">
        <div>
          <dt>Last upload</dt>
          <dd>{formatDate(subject.lastUploadDate)}</dd>
        </div>
        <div>
          <dt>Latest score</dt>
          <dd>{subject.latestScore === null ? "New" : `${subject.latestScore}%`}</dd>
        </div>
      </dl>
      <div className="card-actions">
        <button className="icon-text-button" type="button" onClick={() => onUpload(subject)}>
          <FileUp size={18} />
          Upload
        </button>
        <Link
          className={`icon-text-button ${dailyAvailable ? "" : "disabled"}`}
          to={`/subjects/${subject._id}/test?mode=daily`}
        >
          <Sparkles size={18} />
          {getDailyRevisionLabel(dailyRevision)}
        </Link>
        <Link className="icon-text-button" to={`/subjects/${subject._id}/test?mode=instant`}>
          <Zap size={18} />
          Test Now
        </Link>
        <Link className="icon-text-button" to={`/subjects/${subject._id}/report`}>
          <BarChart3 size={18} />
          Report
        </Link>
      </div>
    </article>
  );
}
